// Yard Studio accounts aren't running on this host yet.
export const onRequest = () => new Response(JSON.stringify({ error: "Yard Studio sign-in is coming back soon. Please request a quote instead." }), {
  status: 503, headers: { "Content-Type": "application/json", "Cache-Control": "no-store" }
});
