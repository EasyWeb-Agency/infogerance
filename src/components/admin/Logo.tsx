/** Logo de l'admin (page de connexion) : wordmark Quel Infogérant de la charte. */
export function Logo() {
  return (
    <div style={{ textAlign: 'center' }}>
      <span style={{ font: "800 36px/1 Inter, sans-serif", letterSpacing: '-0.03em', color: 'var(--theme-text)' }}>
        Quel Infogérant<span style={{ color: '#2F6FEB' }}>.</span>
      </span>
      <span style={{ display: 'block', marginTop: 8, fontSize: 13, opacity: 0.65 }}>Administration</span>
    </div>
  )
}
