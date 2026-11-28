export type StoreProduct = {
  id: number
  name: string
  brand: string
  category: string
  size: string
  price: number
  color: string
  tag: string | null
  image: string | null
  offerEnabled: boolean
  promoPrice: number | null
}

export type TransferDetails = {
  alias: string
  cbu: string
  holder: string
}
