# EXDF Universal interoperability report

21 December 2026 · EDT INC · EXDF candidate standard 1.0.0-rc1

## What worked

A clear, public EXDF package carried readable text between PDF, Word and Markdown in six directions. In two browser engines the saved outputs opened in independent readers. The three imports in each engine also preserved all original bytes when the tester selected the option to include the original. A second set of inputs from independent producers passed the same byte comparison on all three imports. These results apply to the fixtures and features below.

| Direction | Observed result | Material limit |
| --- | --- | --- |
| PDF to EXDF | Page text and the selected words survived, in page order. | Columns, images, tables, fonts and layout can change. No OCR. |
| EXDF to PDF | Independent extraction recovered the test text. Page rendering stayed within the tested margins. | Text reflows on US Letter paper. Tables use separators. No PDF/A or signature transfer. |
| DOCX to EXDF | The check recovered headings, a simple list and a rectangular table. | Inline formatting, numbering, graphics, headers, footers, comments and equations are outside the editable text profile. |
| EXDF to DOCX | An independent Word reader found editable headings, paragraphs, list structure and cells. | Custom styles and page layout can change. Image descriptions and equation text replace objects. |
| Markdown to EXDF | Headings, a list, quote, table and code block survived. | Inline emphasis and link destinations can be lost. HTML, images and nested lists are declined. |
| EXDF to Markdown | A separate Markdown parser recognized headings, a list, table and code. | Escaping and whitespace can change. The output carries no native signatures or private metadata. |

## Corpus and method

The browser exercise used a synthetic field notebook in four formats, with named phrases, a count table, a list, a quote, a code block and accented text. Chromium 160 and Firefox 162 each downloaded six conversions. We checked the files with the Python RC1 reference implementation, JSON Schema validation, a second PDF parser and renderer, a Word reader and a Markdown parser. All 49 output checks passed, including the cross-browser rendering comparison. Render agreement for this example establishes no general layout equivalence.

A separate exchange used a two-page text PDF from ReportLab, a Word file from python-docx, a UTF-8 Markdown file and a public EXDF weather log authored with the Python reference implementation. The tests ran all six directions and converted each result back. All 25 checks passed, including selected text in every return file, RC1 verification, opt-in source equality and absence of an extra original on default return imports. These are small, controlled examples. They do not establish compatibility with every editor, browser, language or document.

The browser uses the RC1 clear-text profile of the JavaScript reference implementation, version independent-js-1.0.0-rc1. The Python cross-check used the 1.0.0-rc1 reference sources. Packaging revision 1.0.0rc1.post1 bundles the six schemas and required imports. It leaves the interchange version unchanged. These checks were performed by EDT INC with separate readers and producers. They convey no third-party certification.

## Preservation, verification and privacy

A conversion produces a separate derivative. Keep your source. An EXDF import can include an exact copy of the original file. This option is off by default because it can carry hidden text, metadata and other private material. Without it, a source digest cannot recover the original. Byte equality of an embedded file says nothing about visual equivalence of the editable copy.

The browser reads and converts public, personal portable RC1 files with empty access lists. It can check supported clear packages without displaying restricted content. A package check distinguishes format, recorded integrity and signature results. Signer trust, originality, current revocation, legal authorization and authenticity require separate evidence. Protected files, workspace packages and document references require their appropriate authorized readers. No decryption keys are collected.

Use trusted public examples only. Processing runs locally in browser memory, without uploading the selected file. The site serves its pages and software over the network. Clear the file to release the active selection and temporary download links. Files already downloaded remain on the device. No malware scan is performed. Limits include one file at a time, 5 MiB per input or result, up to 40 PDF pages, 120,000 text characters and 1,600 blocks. Additional archive and structural limits apply.

## Repeat the exercise

Download the [example files and developer tools](https://exergynet.org/exdf/developers/). Convert one sample, inspect the result with another reader, then try the reverse direction. Compare the text and structure you need. For a preservation check, select the original-copy option on import and compare the embedded source with your own input before sharing.

See the [candidate specification](https://doi.org/10.5281/zenodo.25173745) and [reference schemas and test vectors](https://github.com/ezumba/exergynet-research/tree/main/standards/EXDF-001). EXDF is an emerging candidate standard. The tests measure interoperability on fixtures and provide no evidence of adoption, market share or search ranking.

