import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { Canvas } from '@react-three/fiber'
import { Grid, OrbitControls } from '@react-three/drei'
import './styles.css'

function Room() {
  return (
    <group>
      <mesh position={[0, 0.12, 0]}>
        <boxGeometry args={[5.2, 0.24, 3.8]} />
        <meshStandardMaterial color="#dce8e4" />
      </mesh>
      <mesh position={[-2.5, 1.1, 0]}>
        <boxGeometry args={[0.18, 2.2, 3.8]} />
        <meshStandardMaterial color="#123b4a" />
      </mesh>
      <mesh position={[2.5, 1.1, 0]}>
        <boxGeometry args={[0.18, 2.2, 3.8]} />
        <meshStandardMaterial color="#123b4a" />
      </mesh>
      <mesh position={[0, 1.1, -1.82]}>
        <boxGeometry args={[5.2, 2.2, 0.18]} />
        <meshStandardMaterial color="#123b4a" />
      </mesh>
      <mesh position={[0, 1.1, 1.82]}>
        <boxGeometry args={[5.2, 2.2, 0.18]} />
        <meshStandardMaterial color="#123b4a" />
      </mesh>
      <mesh position={[0, 0.35, 0]}>
        <boxGeometry args={[1.3, 0.18, 0.72]} />
        <meshStandardMaterial color="#e17d52" />
      </mesh>
    </group>
  )
}

function App() {
  return (
    <main className="app-shell">
      <header className="topbar">
        <div className="brand"><span className="brand-mark">F</span><span>floorplan <b>studio</b></span></div>
        <div className="project-name">Casa Valle Norte <span>·</span> v0.1</div>
        <div className="top-actions"><button className="icon-button" aria-label="Deshacer">↶</button><button className="icon-button" aria-label="Rehacer">↷</button><button className="save-button">Guardar</button><div className="avatar">MG</div></div>
      </header>
      <section className="workspace">
        <aside className="sidebar">
          <div className="eyebrow">PROYECTO</div>
          <h1>Casa Valle<br /><em>Norte</em></h1>
          <div className="mode-switch"><button className="active">2D</button><button>3D</button></div>
          <div className="panel-section"><div className="section-heading"><span>Capas</span><button aria-label="Agregar capa">+</button></div><button className="layer selected"><span className="layer-dot walls" />Muros <small>12</small></button><button className="layer"><span className="layer-dot furniture" />Mobiliario <small>8</small></button><button className="layer"><span className="layer-dot openings" />Aberturas <small>5</small></button></div>
          <div className="panel-section tools"><div className="section-heading"><span>Herramientas</span></div><button className="tool active"><span>⌁</span> Seleccionar <kbd>V</kbd></button><button className="tool"><span>＋</span> Dibujar muro <kbd>W</kbd></button><button className="tool"><span>□</span> Insertar objeto <kbd>O</kbd></button></div>
          <div className="sidebar-footer"><span className="status-dot" /> Todos los cambios guardados</div>
        </aside>
        <section className="canvas-area"><div className="canvas-toolbar"><div><button className="toolbar-button active">Planta</button><button className="toolbar-button">Elevación</button></div><div className="zoom-controls"><button>−</button><span>100%</span><button>+</button><button className="fit-button">Ajustar</button></div></div><div className="scene"><Canvas camera={{ position: [6, 6, 6], fov: 42 }}><ambientLight intensity={1.8} /><directionalLight position={[5, 8, 5]} intensity={2} /><Room /><Grid args={[20, 20]} cellSize={0.5} cellThickness={0.5} sectionSize={2} sectionThickness={1} sectionColor="#abc4c2" cellColor="#dbe6e3" fadeDistance={18} infiniteGrid /><OrbitControls enablePan={false} maxPolarAngle={Math.PI / 2.1} minDistance={5} maxDistance={13} /></Canvas><div className="canvas-hint">Arrastra para orbitar · rueda para acercar</div></div></section>
      </section>
    </main>
  )
}

createRoot(document.getElementById('root')!).render(<StrictMode><App /></StrictMode>)
