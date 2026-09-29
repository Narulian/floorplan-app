import { useState } from 'react'
import { Link } from 'react-router-dom'

const steps = [
  { number: '01', title: 'Dibuja tu espacio', text: 'Traza las paredes de tu habitación con medidas reales y crea una planta a tu escala.' },
  { number: '02', title: 'Agrega tus ideas', text: 'Organiza muebles, prueba distribuciones y anota cada detalle de tu proyecto.' },
  { number: '03', title: 'Míralo en 3D', text: 'Recorre tu diseño y comprueba cómo se siente antes de mover un solo mueble.' },
]

export default function OnboardingScreen() {
  const [activeStep, setActiveStep] = useState(0)
  const step = steps[activeStep]

  return (
    <main className="onboarding-page">
      <header className="welcome-header">
        <Link to="/" className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></Link>
        <span className="welcome-kicker">DISEÑA A TU MANERA</span>
      </header>
      <section className="welcome-content">
        <div className="welcome-copy">
          <span className="eyebrow">TU ESPACIO, A TU MEDIDA</span>
          <h1>Imagina tu hogar.<br /><em>Hazlo realidad.</em></h1>
          <p>Diseña, organiza y recorre tus espacios con herramientas simples y una vista 3D que te ayuda a decidir.</p>
          <div className="welcome-step">
            <span className="step-counter">{step.number} / 03</span>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </div>
          <div className="welcome-controls">
            <div className="step-dots" aria-label={`Paso ${activeStep + 1} de 3`}>
              {steps.map((item, index) => (
                <button key={item.number} className={index === activeStep ? 'active' : ''} aria-label={`Ver paso ${index + 1}`} onClick={() => setActiveStep(index)} />
              ))}
            </div>
            {activeStep < steps.length - 1
              ? <button className="button button-secondary" onClick={() => setActiveStep(activeStep + 1)}>Siguiente <span aria-hidden="true">→</span></button>
              : <Link className="button button-primary" to="/editor-2d">Empezar a diseñar <span aria-hidden="true">→</span></Link>}
          </div>
        </div>
        <div className="welcome-art" aria-label="Vista ilustrada de una habitación diseñada">
          <div className="art-label"><span className="status-dot" />Un espacio para ti</div>
          <div className="art-room">
            <div className="art-wall art-wall-back"><span className="art-window" /></div>
            <div className="art-wall art-wall-side" />
            <div className="art-floor" />
            <div className="art-rug" />
            <div className="art-sofa"><span /><span /></div>
            <div className="art-table" />
            <div className="art-plant"><i /><i /><i /><b /></div>
            <div className="art-lamp"><i /><b /></div>
          </div>
          <span className="art-caption">Sala de estar · 19.8 m²</span>
        </div>
      </section>
      <footer className="welcome-footer"><span>FLOORPLAN STUDIO</span><span>Diseña con confianza, desde el primer trazo.</span></footer>
    </main>
  )
}
