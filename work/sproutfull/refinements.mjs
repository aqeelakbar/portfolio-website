function element(tag, text = '', className = '') {
  const node = document.createElement(tag);
  node.textContent = text;
  if (className) node.className = className;
  return node;
}

function wireframeBlocks(kind, count) {
  const block = element('span', '', 'report-wireframe__blocks report-wireframe__blocks--' + kind);
  block.setAttribute('aria-hidden', 'true');
  for (let index = 0; index < count; index++) block.append(element('span'));
  return block;
}

function reportWireframeArea({ label, items, layout }, refined) {
  const area = element('li');
  area.dataset.layout = layout;
  const details = element('ul');
  details.setAttribute('role', 'list');
  for (const text of items) details.append(element('li', text));

  const main = details.firstElementChild;
  if (layout === 'metrics') main.append(wireframeBlocks('metrics', refined ? 2 : 3));
  if (layout === 'focus') {
    main.append(wireframeBlocks('priority', 2));
    details.lastElementChild.append(wireframeBlocks(refined ? 'summary' : 'status', refined ? 1 : 3));
  }
  if (layout === 'expanded') main.append(wireframeBlocks('evidence', 4));
  if (layout === 'progressive') main.append(wireframeBlocks('path', 3));
  area.append(element('strong', label), details);
  return area;
}

class ReportHierarchyFigure extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;

    const { title, caption, states } = this.block;
    const figure = element('figure', '', 'report-editorial');
    const heading = element('h3', title, 'report-editorial__title');
    const comparison = element('div', '', 'report-wireframes');

    for (const { name, areas, annotation } of states) {
      const specimen = element('div', '', 'report-wireframe');
      const refined = areas.some(area => area.layout === 'progressive');
      const sheet = element('div', '', 'report-wireframe__sheet');
      sheet.dataset.model = refined ? 'refined' : 'prior';
      const structure = element('ol', '', 'report-wireframe__areas');
      structure.setAttribute('role', 'list');
      for (const area of areas) structure.append(reportWireframeArea(area, refined));
      sheet.append(wireframeBlocks('masthead', 2), structure);
      specimen.append(element('h4', name), sheet, element('p', annotation));
      comparison.append(specimen);
    }
    figure.append(heading, comparison, element('figcaption', caption));
    this.append(figure);
  }
}

// Values are compared before any display formatting.
export function knownLeaders(values) {
  const eligible = values.filter(value => Number.isFinite(value) && value > 0);
  if (!eligible.length) return [];
  const highest = Math.max(...eligible);
  return values.flatMap((value, index) => value === highest ? [index] : []);
}

const precision = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 2 });
const display = new Intl.NumberFormat('en-GB', { maximumFractionDigits: 0 });

function formatValue(value, formatter) {
  return value == null ? 'Unknown' : formatter.format(value) + ' kg CO₂e';
}

function scenarioPanel({ name, values, decision, assertion }) {
  const panel = element('div', '', 'contributor-panel');
  const table = element('table', '', 'contributor-table');
  table.createCaption().textContent = 'Underlying data';
  const columns = table.createTHead().insertRow();
  for (const label of ['Contributor', 'Recorded value', 'Displayed value']) {
    const th = element('th', label);
    th.scope = 'col';
    columns.append(th);
  }

  const leaders = knownLeaders(values);
  const largest = Math.max(0, ...values.filter(Number.isFinite));
  const body = table.createTBody();
  for (const [index, value] of values.entries()) {
    const row = body.insertRow();
    const nameCell = element('th', 'ABC'[index]);
    nameCell.scope = 'row';
    row.append(nameCell);
    row.insertCell().textContent = formatValue(value, precision);
    const displayCell = row.insertCell();
    displayCell.append(element('span', formatValue(value, display)));
    if (value > 0) {
      const bar = element('span', '', 'contributor-bar');
      bar.setAttribute('aria-hidden', 'true');
      bar.style.setProperty('--contribution-width', (value / largest * 100) + '%');
      if (leaders.includes(index)) bar.classList.add('contributor-bar--leader');
      displayCell.append(bar);
    }
    if (leaders.includes(index)) {
      displayCell.append(element('span', leaders.length > 1 ? 'Joint leader' : 'Leader', 'contributor-leader'));
    }
  }

  const outcomes = element('dl', '', 'contributor-outcomes');
  outcomes.append(
    element('dt', 'Interface state'), element('dd', decision),
    element('dt', 'Regression assertion'), element('dd', assertion)
  );
  panel.dataset.scenario = name;
  panel.append(table, outcomes);
  return panel;
}

class ContributorDemo extends HTMLElement {
  connectedCallback() {
    if (this.firstChild) return;

    const { title, caption, scenarios } = this.block;
    const figure = element('figure', '', 'report-editorial');
    const options = element('fieldset', '', 'contributor-options');
    options.append(element('legend', 'Choose a scenario'));
    const controls = element('div', '', 'contributor-options__choices');
    options.append(controls);
    const panels = element('div', '', 'contributor-panels');
    const status = element('p', '', 'report-visually-hidden');
    status.setAttribute('role', 'status');
    const renderings = scenarios.map(scenarioPanel);

    scenarios.forEach((scenario, index) => {
      const control = element('input');
      control.type = 'radio';
      control.name = 'contributor-scenario';
      control.checked = index === 0;
      const label = element('label');
      label.append(control, element('span', scenario.name));
      controls.append(label);
      const panel = renderings[index];
      panel.inert = index !== 0;
      panels.append(panel);
      control.addEventListener('change', () => {
        if (!control.checked) return;
        renderings.forEach(item => { item.inert = item !== panel; });
        status.textContent = scenario.name + '. ' + scenario.decision;
      });
    });

    figure.append(element('h3', title, 'report-editorial__title'), options, panels, status, element('figcaption', caption));
    this.append(figure);
  }
}

customElements.define('sproutfull-report-hierarchy-figure', ReportHierarchyFigure);
customElements.define('sproutfull-contributor-demo', ContributorDemo);
