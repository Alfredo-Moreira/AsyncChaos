export function GradientText({ children }: { children: React.ReactNode }) {
  return (
    <span className="bg-gradient-to-r from-sky-400 to-cyan-400 bg-clip-text text-transparent">
      {children}
    </span>
  )
}
