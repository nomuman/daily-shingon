type AccountAdmin = {
  getUser(token: string): Promise<{
    data: { user: { id: string } | null };
    error: unknown;
  }>;
  admin: { deleteUser(id: string): Promise<{ error: unknown }> };
};

const headers = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'authorization, apikey, x-client-info, content-type',
  'Cache-Control': 'no-store',
};

export async function handleDelete(request: Request, auth: AccountAdmin): Promise<Response> {
  const failure = (status: number, error: string) => Response.json({ error }, { status, headers });
  if (request.method === 'OPTIONS') return new Response(null, { status: 204, headers });
  if (request.method !== 'POST') return failure(405, 'Method not allowed');
  const token = /^Bearer ([^\s]+)$/i.exec(request.headers.get('Authorization') ?? '')?.[1];
  if (!token) return failure(401, 'Unauthorized');
  try {
    const { data, error } = await auth.getUser(token);
    if (error || !data.user) return failure(401, 'Unauthorized');
    const result = await auth.admin.deleteUser(data.user.id);
    if (result.error) return failure(500, 'Account deletion failed');
    return Response.json({ success: true }, { headers });
  } catch {
    return failure(503, 'Service unavailable');
  }
}
