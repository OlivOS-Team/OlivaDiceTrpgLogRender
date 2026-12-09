interface CodeViewProps {
  text: string
}

export function CodeView({ text }: CodeViewProps) {
  return <pre className="log-code">{text}</pre>
}
