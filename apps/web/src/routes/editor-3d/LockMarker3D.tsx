export default function LockMarker3D() {
  return (
    <group>
      <mesh position={[0, 0, 0.02]}>
        <boxGeometry args={[0.18, 0.14, 0.05]} />
        <meshStandardMaterial color="#f3b94c" />
      </mesh>
      <mesh position={[-0.045, 0.12, 0.02]}>
        <boxGeometry args={[0.035, 0.12, 0.035]} />
        <meshStandardMaterial color="#f3b94c" />
      </mesh>
      <mesh position={[0.045, 0.12, 0.02]}>
        <boxGeometry args={[0.035, 0.12, 0.035]} />
        <meshStandardMaterial color="#f3b94c" />
      </mesh>
      <mesh position={[0, 0.17, 0.02]}>
        <boxGeometry args={[0.09, 0.035, 0.035]} />
        <meshStandardMaterial color="#f3b94c" />
      </mesh>
    </group>
  )
}
