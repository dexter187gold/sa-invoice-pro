/** Map shell nav labels to the active vertical pack terminology */
import { readVerticalLabels } from '../verticals/applyVertical.js'
import { getVerticalPack } from '../verticals/packs.js'

const PATH_LABEL_KEYS = {
  '/tickets': 'ticketsLabel',
  '/field': 'fieldLabel',
  '/products': 'productsLabel',
  '/documents': 'documentsLabel',
  '/quotes': 'quotesLabel',
  '/clients': 'clientsLabel',
}

export function verticalizeNavLinks(links) {
  let labels
  try {
    labels = readVerticalLabels()
  } catch {
    labels = getVerticalPack('it_msp')
  }
  return (links || []).map((item) => {
    const key = PATH_LABEL_KEYS[item.to]
    if (!key || !labels?.[key]) return item
    if (item.to === '/tickets' || item.to === '/products' || item.to === '/documents' || item.to === '/field' || item.to === '/clients' || item.to === '/quotes') {
      return { ...item, label: labels[key] }
    }
    return item
  })
}
