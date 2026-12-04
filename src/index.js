
export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Content-Type": "application/json; charset=utf-8"
    };

    // Разрешаем проверочные запросы браузера
    if (request.method === "OPTIONS") {
      return new Response(null, {
        status: 204,
        headers: corsHeaders
      });
    }

    // Разрешаем только POST
    if (request.method !== "POST") {
      return Response.json(
        { error: "Используй POST-запрос" },
        { status: 405, headers: corsHeaders }
      );
    }

    try {
      // Проверяем наличие Cloudflare AI
      if (!env.AI) {
        return Response.json(
          { error: "Cloudflare AI не подключён к Worker" },
          { status: 500, headers: corsHeaders }
        );
      }

      // Получаем сообщение
      let body;

      try {
        body = await request.json();
      } catch {
        return Response.json(
          { error: "Неверный JSON. Проверь тело запроса." },
          { status: 400, headers: corsHeaders }
        );
      }

      const message = body.message;

      if (
        typeof message !== "string" ||
        message.trim().length === 0
      ) {
        return Response.json(
          { error: "Напиши сообщение для School AI" },
          { status: 400, headers: corsHeaders }
        );
      }

      // Отправляем запрос модели Qwen
      const result = await env.AI.run(
        "@cf/qwen/qwen3.8-27b",
        {
          messages: [
            {
              role: "system",
              content:
                "Ты School AI — дружелюбный школьный ИИ-помощник. " +
                "Отвечай на русском языке. " +
                "Помогай с математикой, русским языком, историей, " +
                "биологией и другими школьными предметами. " +
                "Объясняй сложные темы простыми словами. " +
                "Если ученик просит решить задачу, показывай решение по шагам. " +
                "Будь вежливым, дружелюбным и понятным."
            },
            {
              role: "user",
              content: message.trim()
            }
          ],
          max_tokens: 1024
        }
      );

      // Извлекаем текст ответа из разных форматов
      let reply = "";

      if (typeof result === "string") {
        reply = result;
      } else if (typeof result?.response === "string") {
        reply = result.response;
      } else if (Array.isArray(result?.choices)) {
        const choice = result.choices[0];

        if (typeof choice?.message?.content === "string") {
          reply = choice.message.content;
        } else if (typeof choice?.text === "string") {
          reply = choice.text;
        }
      }

      reply = reply.trim();

      // Проверяем, что модель действительно ответила
      if (!reply) {
        return Response.json(
          {
            error: "Qwen не вернул текстовый ответ",
            debug: {
              resultType: typeof result,
              resultKeys:
                result && typeof result === "object"
                  ? Object.keys(result)
                  : []
            }
          },
          { status: 502, headers: corsHeaders }
        );
      }

      // Возвращаем ответ приложению
      return Response.json(
        {
          reply: reply,
          model: "@cf/qwen/qwen3.8-27b",
          assistant: "School AI"
        },
        { status: 200, headers: corsHeaders }
      );

    } catch (error) {
      return Response.json(
        {
          error: "Ошибка School AI",
          details: error?.message || String(error)
        },
        { status: 500, headers: corsHeaders }
      );
    }
  }
};
