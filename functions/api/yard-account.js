// Yard Studio accounts aren't running on this host yet: report a signed-out visitor.
export const onRequest = () => new Response(JSON.stringify({ user: null, emailEnabled: false, renderEnabled: false }), {
  headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});
