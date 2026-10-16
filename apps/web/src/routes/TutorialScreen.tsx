import { Link } from 'react-router-dom'

export default function TutorialScreen() {
  return (
    <main className="entry-page">
      <header className="entry-header">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
      </header>
      <section className="entry-content tutorial-content">
        <span className="eyebrow">FLOORPLAN STUDIO</span>
        <h1>Tutorial</h1>
        <p>Próximamente: guía completa de todo lo que puedes hacer</p>
        <Link className="button button-secondary tutorial-back" to="/">Volver</Link>
      </section>
      <footer className="entry-footer"><span>FLOORPLAN STUDIO</span><span>Diseña con confianza, desde el primer trazo.</span></footer>
    </main>
  )
}
