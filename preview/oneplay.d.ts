/** One Play player API, DRAFT 0. Only the local stand-in (oneplay.js) exists. Names may change. */
export interface Player { id: string; name: string; lang: string }
export interface Item { id: string; name: string; credits: number; /** 'keep' is bought once, 'use' is used up */ kind: 'keep' | 'use'; owned: number }
export type Purchase = { status: 'paid'; order: string; receipt: string } | { status: 'cancelled' | 'short' | 'unavailable' }
export interface OnePlayGame {
  player: Player | null
  login(): Promise<Player | null>
  shop: {
    items(): Promise<Item[]>
    /** Opens the confirmation. Only the player can go through with it. */
    buy(item: string): Promise<Purchase>
    /** The same key counts once. */
    use(item: string, options: { key: string }): Promise<{ ok: boolean; left: number }>
  }
}
declare global {
  const OnePlay: { init(options: { game: string; /** stand-in only: the live service will know the items */ items?: Omit<Item, 'owned'>[] }): Promise<OnePlayGame> }
}
