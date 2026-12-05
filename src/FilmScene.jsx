import { Canvas } from "@react-three/fiber";
import { Float, OrbitControls, Stars } from "@react-three/drei";

export default function FilmScene() {
  return <Canvas camera={{ position:[0,0,7], fov:48 }} dpr={[1,1.25]}>
    <ambientLight intensity={0.55}/>
    <pointLight position={[4,4,5]} intensity={30} color="#d9a86c"/>
    <pointLight position={[-4,-2,2]} intensity={12} color="#8b5c36"/>
    <Stars radius={45} depth={30} count={500} factor={2.2} saturation={0} fade speed={0.35}/>
    <Float speed={1.1} rotationIntensity={0.18} floatIntensity={0.35}>
      <mesh rotation={[0.35,0.35,0.2]}><torusGeometry args={[2.15,0.018,12,96]}/><meshStandardMaterial color="#d6a66b" metalness={0.85} roughness={0.25}/></mesh>
      <mesh rotation={[0.35,0.35,0.2]}><torusGeometry args={[1.55,0.025,12,80]}/><meshStandardMaterial color="#8e6846" metalness={0.75} roughness={0.3}/></mesh>
      <mesh position={[0,0,0.05]} rotation={[0.2,0.3,0]}><cylinderGeometry args={[0.8,0.8,0.08,48]}/><meshStandardMaterial color="#26201a" metalness={0.7} roughness={0.28}/></mesh>
      {Array.from({length:8},(_,i)=><mesh key={i} position={[Math.cos(i*Math.PI/4)*0.48,Math.sin(i*Math.PI/4)*0.48,0.11]}><cylinderGeometry args={[0.11,0.11,0.025,20]}/><meshStandardMaterial color="#d2a16a" metalness={0.7}/></mesh>)}
    </Float>
    <OrbitControls enableZoom={false} enablePan={false} autoRotate autoRotateSpeed={0.35}/>
  </Canvas>;
}
