# Westcott and Hort's list of the Old Testament in the New

"Quotations from the Old Testament", the last appendix of B. F. Westcott and F. J. A. Hort,
_The New Testament in the Original Greek: Introduction, Appendix_ (1882), pp. 174-188, public
domain. It lists every passage they printed in capitals as taken from the Old Testament,
quotations and allusions together: "it has not been found possible to draw and maintain a clear
line of distinction".

`quotations.txt` was copied by eye from the page images of two scans, since the machine text of
both is poor: [pp. 174-187](https://archive.org/details/newtestamentino05unkngoog) and
[p. 188](https://archive.org/details/newtestamentinor82west), fetched 2026-12-25. Each of its
1,373 references was then looked for in the machine text of those scans, and the ten not found
there were looked at again on the page.

It is as printed, misprints and all, but for these:

- The books have the app's `osis_code`s, and the numerals are Arabic.
- The Septuagint's or the Hebrew's own chapter and verse, given in brackets, is left out, as are
  "cf.", "marg." and "(two texts of LXX)".
- A dash, for the same verse again, is that verse.
- `f` is "f." (and the verse after), `ff` is "ff.", and `*` marks one they would have added had
  the text not been set already.
- `Heb`, `Chald` and `LXX` are theirs: the words agree with that text and not the other.

`tools/build-allusions.mjs` makes `src/features/quotations/allusions.json` from it, and says what
it corrects and leaves out.
