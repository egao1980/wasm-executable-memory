# Frozen observations on E

The selector provided only the masked E.wasm with code intact. It contains 101 defined functions and one unnamed function import. WABT disassembly has 11,376 instructions. Of 95 eligible typed forms with 168 occurrences, the old bank knows 63 and the updated one 73. Nonoverlapping coverage rises from 472 to 543 instructions of the 713 eligible. With three or more operators it rises from 151 to 207.

Two additional complete function bodies are exact hits. Function 65 computes (x + a − 1) & (−a), which rounds up to alignment a when a is a power of two and the sum does not overflow. Function 77 computes (−x) & x, the lowest set bit. Both have typical runtime uses. Their presence alongside allocation patterns suggests much of the gain may come from shared runtime code. The masked code gives little evidence of the package's identity. No format prediction. Dynamic execution remains to be checked.
