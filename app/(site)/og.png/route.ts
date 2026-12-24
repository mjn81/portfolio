import Image from "../opengraph-image"

// The default share image at a fixed address. The generated opengraph-image routes get a
// hashed path inside a route group, so structured data and fallbacks cannot name them.
export const revalidate = 86400

export const GET = () => Image()
