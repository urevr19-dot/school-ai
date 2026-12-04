
export default {
  async fetch(request, env) {
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return Response.json(
        { error: "Используй POST-запрос" },
        { headers: corsHeaders }
      );
    }

    try {
      const body = await request.json();
      const message = body.message;

      if (!message || typeof message !== "string") {
        return Response.json(
          { error: "Напиши сообщение" },
          { status: 400, headers: corsHeaders }
        );
      }

      const result = await env.AI.run(
        "@cf/qwen/qwen3.8-27b",
        {
          messages: [
            {
              role: "system",
              content: "Ты School AI — дружелюбный помощник школьника. Отвечай на русском языке, понятно и помогай разбираться с уроками и домашними заданиями."
            },
            {
              role: "user",
              content: message
            }
          ],
          max_tokens: 1024
        }
      );

      return Response.json(
        { reply: result.response },
        { headers: corsHeaders }
      );

    } catch (error) {
      return Response.json(
        { error: "Ошибка School AI: " + error.message },
        { status: 500, headers: corsHeaders }
      );
    }
  }
};
