# Fonts in the offline editor

These WOFF subsets keep the editor usable without a network connection.
They are separate from the interpreter. See [OFL.txt](OFL.txt) for their
copyright notices and the SIL Open Font License 1.1.

| File | Typeface | Source |
| --- | --- | --- |
| Regular.woff | Noto Sans Arabic 2.005 regular | [Noto Arabic](https://github.com/notofonts/arabic) |
| Bold.woff | Noto Sans Arabic 2.005 bold | [Noto Arabic](https://github.com/notofonts/arabic) |
| mono.woff | Noto Sans Mono 2.006 regular | [Noto](https://github.com/notofonts/latin-greek-cyrillic) |
| head.woff | Inter 4.001 bold | [Inter](https://github.com/rsms/inter) |

The subsets were created with fontTools. The build embeds their bytes
and the license notice in the standalone HTML file.
