import init, { WasmShlesha } from 'shlesha';
import wasm from 'shlesha/shlesha_bg.wasm?url';
import { scripts } from './script.js';
import { me } from './me.svelte';

let it: ReturnType<typeof scripts> | undefined;

/** Shlesha, and the table for the texts that VedaVMS types in Baraha. */
export async function ready() {
  const [, table] = await Promise.all([init({ module_or_path: wasm } as never), fetch('/data/scripts/baraha-vedavms.yaml').then((r) => r.text())]);
  const s = new WasmShlesha();
  s.loadSchemaFromString(table, 'baraha-vedavms');
  it = scripts((a, b, c) => s.transliterate(a, b, c));
}
/** A word or a text, in the script the reader has chosen. */
export const t = (s: string) => it!.to(s, me.z);
/** A text as its own tradition writes it. */
export const source = (s: string, script: string) => it!.source(s, script);
/** For comparing: in devanāgarī, whatever the reader reads. */
export const deva = (s: string) => it!.to(s, 0);
export const roman = (s: string) => it!.to(s, 1);
