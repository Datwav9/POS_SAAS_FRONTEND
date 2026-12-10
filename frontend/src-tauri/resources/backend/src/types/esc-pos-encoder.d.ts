declare module 'esc-pos-encoder' {
  class EscPosEncoder {
    initialize(): this;
    newline(): this;
    line(text: string): this;
    align(alignment: 'left' | 'center' | 'right'): this;
    cut(): this;
    encode(): Buffer;
  }
  export = EscPosEncoder;
}
