<script lang="ts">
  let { id }: { id: string } = $props();
</script>

<!-- A static field sketch, separate from the live map and its pollution values. -->
<svg viewBox="0 0 240 182" aria-hidden="true" focusable="false">
  <defs>
    <pattern id="survey-grid" width="48" height="24" patternUnits="userSpaceOnUse" y="6">
      <path d="M0 0 48 24M48 0 0 24" fill="none" stroke="var(--hair)" stroke-width=".45"/>
    </pattern>
    <pattern id="sand-flecks" width="39" height="23" patternUnits="userSpaceOnUse">
      <path fill="#d4ae73" d="M3 8h4v1H3zM28 20h3v1h-3zM19 11h2v1h-2z"/>
      <path fill="#fff5d5" d="M24 6h6v1h-6zM9 18h3v2H9z"/>
    </pattern>
    <g id="reed">
      <path d="M0 0h-3v-5h-2v-3h3v2h2v-6h2v8h2v-4h3v3H5v3H3v2z" fill="#446d51"/>
      <path d="M-5-8h2v2h-2zM0-12h2v6H0zM5-8h2v2H5z" fill="#94ac5f"/>
    </g>
    <g id="stone">
      <path fill="#b68e64" d="M-2 0 7 4 15 0 7-3Z"/>
      <path fill="#907d71" d="M0 0v-3l4-3h4l3 3v3L6 2Z"/>
      <path fill="#d4c3a9" d="m0-3 4-3h4l3 3-5 2Z"/>
      <path fill="#615957" d="M6-1l5-2v3L6 2Z"/>
    </g>
  </defs>

  <path fill="url(#survey-grid)" d="M0 57 113 1h14l113 56v69l-110 55h-20L0 126Z"/>
  <path fill="#dce4e8" d="m14 119 106-53 106 53-106 53Z"/>
  <path fill="#864937" d="M24 68 120 116 216 68v46l-96 48-96-48Z"/>
  <g transform="matrix(1 .5 0 1 24 68)">
    <path fill="#b86a43" d="M0 0h96v32H77v4H58v-7H44v-2H28v5H12v-6H0Z"/>
    <path fill="#e29e5b" d="M0 0h96v11H84v3H65v-4H54v7H37v-3H23v-4H0Z"/>
    <path fill="#6c4036" d="M5 38h9v3H5zM21 34h10v5H21zM60 39h6v3h-6zM75 26h8v4h-8zM44 21h5v3h-5z"/>
    <path fill="#f3bd72" d="M0 0h96v5H0zM8 16h10v3H8zM51 25h5v3h-5zM75 20h12v2H75z"/>
  </g>
  <g transform="matrix(-1 .5 0 1 216 68)">
    <path fill="#603d38" d="M0 0h96v46H0Z"/>
    <path fill="#92533a" d="M0 0h96v32H80v4H62v-7H45v-3H27v5H0Z"/>
    <path fill="#b87545" d="M0 0h96v11H74v4H51V9H40v6H12v-5H0Z"/>
    <path fill="#ce945d" d="M0 0h96v5H0zM14 20h7v3h-7zM48 17h10v4H48zM77 26h5v2h-5z"/>
    <path fill="#583736" d="M9 35h9v3H9zM22 24h11v4H22zM51 37h13v3H51zM68 20h6v4h-6z"/>
  </g>
  <path fill="var(--t-sand)" d="M24 68 120 20 216 68 120 116Z"/>
  <path fill="url(#sand-flecks)" d="M24 68 120 20 216 68 120 116Z"/>
  <path fill="none" stroke="#fff4cc" stroke-width="1.5" d="m25 68 95 47 95-47"/>
  <path fill="#dbb779" d="m56 70 26-9 24-17 42 5 35 22-34 7-7 14-29 5-23-15Z"/>
  <path fill="var(--p-oil)" d="M57 69h6v-4h14v-3h12v-6h8v-3h-8v-5h13v-4h15v3h12v3h16v6h-6v4h20v-3h12v4h-4v4h12v5h-7v3h-21v3h-13v5h10v5h-8v4h-12v4h-17v-3H99v-6h9v-4H97v-3H76v-3H64v-3h-7Z"/>
  <path fill="#191f33" d="M72 69h16v-3h12v-6h14v-5h11v4h-4v5h14v3h14v4h-17v3h-11v8h9v5h-17v-8h-6v-6H86v-2H72Z"/>
  <path fill="#696491" d="M82 65h12v-3h5v5H82zM130 53h10v2h-10zM146 68h16v2h-16zM116 88h13v2h-13zM97 51h8v2h-8z"/>
  <path fill="#80b5b2" d="M99 62h8v2h-8zM108 59h6v2h-6zM138 70h10v2h-10zM126 85h6v2h-6z"/>
  <path fill="#fff" d="M95 64h4v2h-4zM151 68h5v1h-5zM114 51h6v1h-6z"/>
  <path fill="var(--p-oil)" d="M69 57h9v3h-9zM154 81h7v3h-7zM104 98h5v2h-5zM89 83h5v2h-5zM150 52h5v2h-5z"/>
  <use href="#stone" x="48" y="63"/><use href="#stone" x="127" y="39"/>
  <use href="#stone" x="163" y="86"/><use href="#stone" x="175" y="82"/>
  <use href="#reed" x="70" y="50"/><use href="#reed" x="169" y="53"/>
  <use href="#reed" x="82" y="90"/><use href="#reed" x="187" y="76"/>
  <path fill="#b98c58" d="m101 41 13-5 7 3-14 5Z"/>
  <path fill="var(--ink)" d="M102 19h3v23h-3zM88 9h31v17H88z"/>
  <text x="103.5" y="21" text-anchor="middle" fill="white" font-family="var(--font-code)" font-size="10" font-weight="600">{id}</text>
</svg>

<style>
  svg { display: block; width: 100%; max-height: 54svh; }
</style>
