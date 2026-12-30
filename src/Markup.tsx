import { createElement, Fragment } from 'react'

// Preserve the original SVG and dialog elements without adding layout wrappers.
export function Markup({ html }: { html: string }) {
  if (!html) return null
  const template = document.createElement('template')
  template.innerHTML = html
  return <>{Array.from(template.content.childNodes).map((node, index) => {
    if (!(node instanceof Element)) return <Fragment key={index}>{node.textContent}</Fragment>
    const props: Record<string, unknown> = { key: index }
    for (const attr of Array.from(node.attributes)) {
      const name = attr.name === 'class' ? 'className' : attr.name
      props[name] = ['hidden', 'disabled'].includes(name) ? true : attr.value
    }
    props.dangerouslySetInnerHTML = { __html: node.innerHTML }
    return createElement(node.localName, props)
  })}</>
}
