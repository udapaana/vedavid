export type Opening = [text: string, edition: string];
export interface Node { d: string; n: string; name?: string; id?: string; c: number; r?: [from: number, count: number][]; o?: Opening; parts?: Node[] }
export interface Scheme { k: string; divisions: Record<string, string>; tree: Node[] }
export interface Edition { title: string; url?: string; layer: string; layer_name: string; script: string; accents?: string; note?: string; chosen: number; passages: number; in?: number[]; rest?: number }
export interface Beside { kind: string; name?: string; title?: string; en?: string; in: number[]; rest?: number }
/** What the source prints with a text and is not the text, by name: the ṛṣi, the devatā, counts, numbers. A value may be of some verses only, or in doubt. */
export type Value = string | number | boolean | { value: string | number | boolean; verses?: string; doubt?: boolean };
export type Meta = Record<string, Value | Value[]>;
export interface Aside { kind: string; text: string }
export interface Layer { state: string; edition?: string; records?: string[]; text?: string; meta?: Meta; unconfirmed?: boolean; beside?: Record<string, string[]>; before?: Aside[]; after?: Aside[] }
export interface Passage { id: string; n: string; l: Record<string, Layer>; recensions?: Record<string, Layer & { same_letters?: boolean }> }
export interface Entry { record?: string; text?: string; label?: string; see?: string; to?: string; unconfirmed?: boolean; item?: string; item_page?: number; printed_page?: number }
export interface Contents { id: string; name: string; en: string; cite: string; n: number; layers: Record<string, { name: string; accented: number; plain: number; unsettled: number; missing: number }>; recensions: Record<string, string>; starts: number[]; schemes: Scheme[]; editions: Record<string, Edition>; beside: Record<string, Beside>; books: string[]; said?: Record<string, string> }
export interface WorkRow { id: string; name: string; en: string; group: string; n: number; divisions: string[][]; accented: number }
export interface BookRow { k: string; work: string; name: string; en: string; n: number; beside?: number; paged?: number }
export interface Shakha { id: string; name?: string; en?: string; works: WorkRow[]; books: BookRow[]; wanting: string[] }
export interface Index { version: string; groups: string[]; vedas: { id: string; name: string; shakhas: Shakha[] }[] }
export interface BookNode { k: string; t: string; i?: number; s?: number; parts?: BookNode[] }
export interface Book extends BookRow { of: string; starts: number[]; tree: BookNode[] }
/** A lowest division, with the way to it. */
export interface Section { path: string[]; node: Node }
