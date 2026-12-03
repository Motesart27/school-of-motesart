(() => {
  const current = new URL('https://school-of-motesart.netlify.app/rhythm-racer');
  const requested = new URLSearchParams(window.location.search);
  const fields = {
    mode: /^(academic|game)$/,
    assignment_id: /^[a-zA-Z0-9_-]{1,128}$/,
    concept: /^[a-zA-Z0-9_.-]{1,128}$/,
    concept_id: /^[a-zA-Z0-9_.-]{1,128}$/,
    level: /^[1-5]$/,
    curriculum: /^[a-zA-Z0-9_-]{1,128}$/,
    curriculum_version: /^[a-zA-Z0-9_.-]{1,128}$/,
    exercise: /^[a-zA-Z0-9_-]{1,128}$/,
  };
  let unresolvedContext = Boolean(window.location.hash);
  for (const [name, valid] of Object.entries(fields)) {
    const values = requested.getAll(name);
    if (values.length === 1 && valid.test(values[0])) {
      current.searchParams.set(name, values[0]);
    } else if (values.length) {
      unresolvedContext = true;
    }
  }
  for (const name of requested.keys()) {
    if (!Object.hasOwn(fields, name)) unresolvedContext = true;
  }
  if (unresolvedContext) current.searchParams.set('mode', 'academic');
  document.querySelector('#launch').href = current.href;
  window.location.replace(current.href);
})();
