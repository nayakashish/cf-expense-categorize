interface Env {
  AI: any;
  API_KEY: string;
}

export default {
  async fetch(request: Request, env: Env): Promise<Response> {
    // Enable CORS
    const corsHeaders = {
      'Access-Control-Allow-Origin': '*',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-API-Key',
    };

    if (request.method === 'OPTIONS') {
      return new Response(null, { headers: corsHeaders });
    }

    const url = new URL(request.url);

    // Simple API key check for categorize endpoint
    const apiKey = request.headers.get('X-API-Key');
    const isApiEndpoint = url.pathname === '/categorize';

    if (isApiEndpoint && (!apiKey || apiKey !== env.API_KEY)) {
      return new Response(
        JSON.stringify({ error: 'Invalid or missing API key. Include X-API-Key header.' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // GET /categories - Return available categories (public)
    if (url.pathname === '/categories' && request.method === 'GET') {
      const categories = [
        'Housing',
        'Phone Plan',
        'Subscriptions',
        'Groceries',
        'Dining Out',
        'Jetta Gas',
        'Jetta Maintenance',
        'Transportation',
        'Social & Fun',
        'Clothing',
        'Education',
        'Generosity',
        'Other'
      ];
      
      return new Response(JSON.stringify({ categories }), {
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      });
    }

    // POST /categorize - Categorize an expense (requires API key)
    if (url.pathname === '/categorize' && request.method === 'POST') {
      try {
        const { merchant, amount } = await request.json();

        if (!merchant) {
          return new Response(
            JSON.stringify({ error: 'merchant is required' }),
            { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
          );
        }

        // Build prompt for AI
        const categories = [
          'Housing',
          'Phone Plan',
          'Subscriptions',
          'Groceries',
          'Dining Out',
          'Jetta Gas',
          'Jetta Maintenance',
          'Transportation',
          'Social & Fun',
          'Clothing',
          'Education',
          'Generosity',
          'Other'
        ];

        const prompt = `You are an expense categorization assistant. Given a merchant name${amount ? ' and purchase amount' : ''}, categorize it into one of these exact categories:

${categories.join('\n')}

Merchant: ${merchant}${amount ? `\nAmount: $${amount}` : ''}

Respond with ONLY the category name, nothing else. Use your best judgment based on what the merchant likely sells.

Category:`;

        // Call Cloudflare AI
        const aiResponse = await env.AI.run('@cf/meta/llama-3.1-8b-instruct', {
          messages: [
            { role: 'system', content: 'You are a helpful assistant that categorizes expenses. Always respond with only the category name.' },
            { role: 'user', content: prompt }
          ],
          max_tokens: 50,
          temperature: 0.3
        });

        let category = aiResponse.response?.trim() || 'Other';
        
        // Clean up the response and validate
        category = category.replace(/['"]/g, '').trim();
        
        // Check if the category is valid, otherwise default to Other
        if (!categories.includes(category)) {
          // Try to find a partial match
          const match = categories.find(cat => 
            category.toLowerCase().includes(cat.toLowerCase()) ||
            cat.toLowerCase().includes(category.toLowerCase())
          );
          category = match || 'Other';
        }

        return new Response(
          JSON.stringify({
            merchant,
            amount: amount || null,
            category,
            confidence: 'high'
          }),
          {
            headers: { ...corsHeaders, 'Content-Type': 'application/json' }
          }
        );

      } catch (error) {
        return new Response(
          JSON.stringify({ error: error.message }),
          { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }
    }

    return new Response('Not Found', { status: 404, headers: corsHeaders });
  }
}