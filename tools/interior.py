"""Shared navigation for pages one level below the homepage."""


def topbar(active):
    links = [("map", "map/", "Full map"), ("flights", "flights/", "Flights"),
             ("hub", "case-studies/", "Case studies")]

    def link(key, path, title):
        current = ' aria-current="page"' if key == active else ""
        return f'<a href="../{path}"{current}>{title}</a>'

    nav = "\n      ".join(link(*item) for item in links)
    return f"""  <a class="skip" href="#main">Skip to content</a>
  <header class="topbar">
    <a class="brand" href="../" aria-label="sanay.space home"><img src="../assets/img/favicon.svg" width="28" height="28" alt="" /><span>sanay.space</span></a>
    <nav aria-label="Site">
      <a class="extra" href="../#story">Story</a>
      {nav}
      <a href="#contact">Contact</a>
    </nav>
  </header>
"""


def footer():
    return """  <footer class="farewell" id="contact">
    <div class="wrap">
      <h2>Say <em>hello.</em></h2>
      <nav aria-label="Contact">
        <a href="https://www.linkedin.com/in/sanay-shah/" rel="me">LinkedIn ↗</a>
        <a href="https://www.instagram.com/_s4nay/" rel="me">Instagram ↗</a>
        <a href="https://tally.so/r/GeeyVk" target="_blank" rel="noopener">Get in touch ↗</a>
        <a href="https://www.instagram.com/sanay.photography/" rel="me">Photography ↗</a>
        <a href="https://beliapp.co/app/Sanyo14" rel="me">Beli ↗</a>
        <a href="../hi/">All my links →</a>
      </nav>
      <p class="mono"><a href="../">← sanay.space</a> · Based in London</p>
    </div>
  </footer>
"""
