const filters = document.querySelector(".filters");
const stories = [...document.querySelectorAll(".story")];
const empty = document.querySelector(".empty");
const active = { field: new Set(), status: new Set() };
const attribute = { field: "fields", status: "statuses" };

function apply() {
  let shown = 0;
  for (const story of stories) {
    const visible = Object.keys(active).every((key) => {
      if (active[key].size === 0) return true;
      const values = story.dataset[attribute[key]].split(" ");
      return [...active[key]].some((value) => values.includes(value));
    });
    story.hidden = !visible;
    if (visible) shown += 1;
  }
  empty.hidden = shown > 0;
  const params = new URLSearchParams();
  for (const key of Object.keys(active)) if (active[key].size) params.set(key, [...active[key]].join(","));
  const query = params.toString();
  history.replaceState(null, "", query ? `?${query}` : location.pathname);
}

for (const group of filters.querySelectorAll(".filter")) {
  const key = group.dataset.filter;
  for (const button of group.querySelectorAll("button")) {
    button.addEventListener("click", () => {
      const value = button.dataset.value;
      const on = !active[key].has(value);
      if (on) active[key].add(value);
      else active[key].delete(value);
      button.setAttribute("aria-pressed", String(on));
      apply();
    });
  }
}

const params = new URLSearchParams(location.search);
for (const key of Object.keys(active)) {
  for (const value of (params.get(key) ?? "").split(",").filter(Boolean)) {
    const button = filters.querySelector(`[data-filter="${key}"] [data-value="${value}"]`);
    if (button) {
      active[key].add(value);
      button.setAttribute("aria-pressed", "true");
    }
  }
}
filters.hidden = false;
apply();
