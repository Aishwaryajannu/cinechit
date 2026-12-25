// Supabase signs people in by email, so someone who gives no email gets a
// placeholder address made from their username. No email is ever sent to it.
export const USERNAME_RULE = /^[a-z0-9._]{3,20}$/;
export const cleanUsername = (value) => value.trim().toLowerCase().replace(/\s+/g, '.');
export const toEmail = (username) => `${cleanUsername(username)}@movienight.example`;
