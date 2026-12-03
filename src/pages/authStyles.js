// Shared look for the signed-out account screens (forgot password, new
// password). Values match Login.jsx so the three screens read as one flow.
export const A = {
  page: { minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', background: 'linear-gradient(135deg,#0f0c29,#302b63,#24243e)', fontFamily: "'DM Sans',sans-serif", padding: 16 },
  card: { background: 'rgba(255,255,255,0.05)', backdropFilter: 'blur(20px)', borderRadius: 20, padding: '28px 22px', width: '100%', maxWidth: 420, boxShadow: '0 8px 40px rgba(0,0,0,0.5)', border: '1px solid rgba(255,255,255,0.1)', display: 'flex', flexDirection: 'column', alignItems: 'stretch', color: '#fff' },
  backLink: { alignSelf: 'flex-start', minHeight: 44, display: 'inline-flex', alignItems: 'center', gap: 8, color: '#f0abfc', fontSize: 14, fontWeight: 600, textDecoration: 'none' },
  logoCircle: { alignSelf: 'center', width: 64, height: 64, borderRadius: '50%', background: '#fff', overflow: 'hidden', display: 'flex', alignItems: 'center', justifyContent: 'center', marginBottom: 16 },
  logoImg: { width: 58, height: 58, objectFit: 'contain' },
  iconCircle: { alignSelf: 'center', width: 64, height: 64, borderRadius: '50%', background: 'rgba(217,70,239,0.16)', border: '1px solid rgba(240,171,252,0.5)', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#f0abfc', marginBottom: 16 },
  title: { margin: '0 0 10px', fontSize: 26, lineHeight: '32px', fontWeight: 700, color: '#fff', fontFamily: "'Outfit',sans-serif" },
  body: { margin: '0 0 22px', fontSize: 16, lineHeight: '24px', color: 'rgba(255,255,255,0.86)' },
  note: { margin: 0, fontSize: 13, lineHeight: '19px', color: 'rgba(255,255,255,0.74)' },
  label: { fontSize: 13, lineHeight: '20px', fontWeight: 600, color: 'rgba(255,255,255,0.86)', marginBottom: 4 },
  input: { height: 48, boxSizing: 'border-box', padding: '0 14px', borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.07)', color: '#fff', fontSize: 16, outline: 'none', fontFamily: "'DM Sans',sans-serif" },
  passwordWrap: { display: 'flex', alignItems: 'center', height: 48, boxSizing: 'border-box', borderRadius: 10, border: '1px solid rgba(255,255,255,0.22)', background: 'rgba(255,255,255,0.07)' },
  passwordInput: { flex: 1, minWidth: 0, height: 46, padding: '0 14px', border: 'none', background: 'transparent', color: '#fff', fontSize: 16, outline: 'none', fontFamily: "'DM Sans',sans-serif" },
  showBtn: { width: 68, height: 46, border: 'none', borderLeft: '1px solid rgba(255,255,255,0.16)', background: 'transparent', color: '#f0abfc', fontSize: 14, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
  btn: { minHeight: 50, borderRadius: 10, border: 'none', background: 'linear-gradient(135deg,#d946ef,#a855f7)', color: '#fff', fontSize: 16, fontWeight: 700, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif", textDecoration: 'none', display: 'flex', alignItems: 'center', justifyContent: 'center' },
  btnDisabled: { opacity: 0.55, cursor: 'default' },
  secondaryBtn: { minHeight: 48, marginTop: 10, borderRadius: 10, border: '1px solid rgba(255,255,255,0.28)', background: 'transparent', color: '#fff', fontSize: 15, fontWeight: 600, cursor: 'pointer', fontFamily: "'DM Sans',sans-serif" },
  error: { margin: '0 0 14px', fontSize: 14, lineHeight: '20px', color: '#fca5a5' },
  ok: { color: '#86efac' },
}
