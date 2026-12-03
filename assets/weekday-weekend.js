(() => {
  'use strict';
  const data = window.weekdayWeekendData;
  if (!data || !document.getElementById('travel-patterns')) return;
  const $ = id => document.getElementById(id);
  const fmt = value => new Intl.NumberFormat('en-US', {maximumFractionDigits: 0}).format(value);
  const names = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
  const holidayNames = {thanksgiving: 'Thanksgiving', black_friday: 'Black Friday', christmas: 'Christmas'};
  const colors = ['#829baf', '#24659a', '#d38068', '#329c85'];
  const esc = s => String(s).replace(/[&<>"']/g, c => ({'&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;'}[c]));
  const dayMs = 86400000;
  const utc = s => Date.parse(s + 'T12:00:00Z');
  let view = 'week';
  const byDate = new Map(data.days.map(d => [d.date, d]));
  const average = values => values.length ? values.reduce((a,b) => a+b, 0) / values.length : null;
  const count = (d, mode) => mode === 'all' ? Object.values(d.counts).reduce((a,b) => a+b, 0) : d.counts[mode] || 0;
  data.modes.forEach(m => $('pattern-mode').add(new Option(m.label, m.key)));
  data.years.forEach(y => $('pattern-year').add(new Option(String(y), String(y))));

  function draw() {
    const compareModes = $('pattern-compare').value === 'modes';
    const selectedYear = $('pattern-year').value;
    const selectedMode = $('pattern-mode').value;
    $('pattern-year-label').hidden = !compareModes;
    $('pattern-mode-label').hidden = compareModes;
    $('pattern-exclude-label').hidden = view !== 'week';
    const years = compareModes && selectedYear !== 'all' ? [Number(selectedYear)] : data.years;
    const holidayYearAvailable = year => {
      const center = data.holidays[year][view];
      return data.days.some(d => d.year === year && Math.abs(utc(d.date) - utc(center)) <= 7 * dayMs);
    };
    const chartYears = view === 'week' ? years : years.filter(holidayYearAvailable);
    const cleanDays = data.days.filter(d => years.includes(d.year) && (view !== 'week' || !$('pattern-exclude').checked || !d.holiday));
    const offsets = view === 'week' ? [0,1,2,3,4,5,6] : Array.from({length:15}, (_,i) => i-7);
    const specs = compareModes ? data.modes.map(m => ({id:m.key, label:m.label, color:m.color, mode:m.key})) : chartYears.map(y => ({id:y, label:String(y), color:colors[data.years.indexOf(y) % colors.length], mode:selectedMode, year:y}));
    const series = specs.map(s => ({...s, points:offsets.map(x => {
      let rows;
      if (view === 'week') rows = cleanDays.filter(d => d.weekday === x && (!s.year || d.year === s.year));
      else rows = chartYears.filter(y => !s.year || y === s.year).map(y => {
        const date = new Date(utc(data.holidays[y][view]) + x * dayMs).toISOString().slice(0,10);
        return byDate.get(date);
      }).filter(Boolean);
      return {x, y:average(rows.map(d => count(d,s.mode))), n:rows.length, dates:rows.map(d => d.date)};
    })}));
    const axisLabel = x => view === 'week' ? names[x] : x === 0 ? holidayNames[view] : view === 'thanksgiving' && x === 1 ? 'Black Friday' : (x < 0 ? Math.abs(x)+' days before' : x+' days after');
    const modeLabel = compareModes || selectedMode === 'all' ? 'All travel types' : data.modes.find(m => m.key === selectedMode).label;
    const pool = cleanDays.map(d => ({...d, value:count(d,compareModes ? 'all' : selectedMode)}));
    const weekday = average(pool.filter(d => d.weekday < 5).map(d => d.value));
    const weekend = average(pool.filter(d => d.weekday >= 5).map(d => d.value));
    if (view === 'week') {
      const change = weekday ? (weekend / weekday - 1) * 100 : null;
      $('pattern-summary').innerHTML = `<div><span>Weekday daily average</span><strong>${weekday === null ? 'No data' : fmt(weekday)}</strong></div><div><span>Weekend daily average</span><strong>${weekend === null ? 'No data' : fmt(weekend)}</strong></div><div><span>Weekend vs weekday</span><strong>${change === null ? 'No data' : (change>0?'+':'')+change.toFixed(1)+'%'}</strong></div>`;
    } else {
      const centers = chartYears.map(y => byDate.get(data.holidays[y][view])).filter(Boolean);
      const values = centers.map(d => count(d,compareModes ? 'all' : selectedMode));
      $('pattern-summary').innerHTML = `<div><span>Holiday daily average</span><strong>${values.length ? fmt(average(values)) : 'No data'}</strong></div><div><span>Holiday dates observed</span><strong>${centers.length}</strong></div><div><span>Window around the holiday</span><strong>7 days each side</strong></div>`;
    }
    $('pattern-chart-title').textContent = view === 'week' ? 'Average trips by day of the week' : `Daily trips around ${holidayNames[view]}`;
    $('pattern-chart-subtitle').textContent = `${modeLabel} · ${compareModes ? selectedYear === 'all' ? view === 'week' ? 'All observed dates' : 'Average across available years' : selectedYear : 'One line per year'} · ${view === 'week' ? 'Mean per observed date' : compareModes && selectedYear === 'all' ? 'Mean at each relative day' : 'Trips per calendar date'}`;
    $('pattern-legend').innerHTML = series.map(s => `<span><i style="background:${s.color}"></i>${esc(s.label)}</span>`).join('');
    const unavailable = years.filter(y => !chartYears.includes(y));
    $('pattern-message').textContent = unavailable.length ? `${unavailable.join(', ')}: this holiday window is outside the available data. Missing dates are left blank.` : 'Hover over or focus on a dot for its value and the number of dates behind it. Missing dates are left blank.';
    $('pattern-reading').textContent = view === 'week' ? 'Each point is an average for one weekday. Averaging instead of adding totals keeps weekdays with more observed dates from appearing busier just because they occur more often. Weekend columns are shaded. The summary compares all selected weekday dates with all selected weekend dates.' : 'The center line marks the actual holiday date in each year. Points align by days before or after that date. In the Thanksgiving view, the next point is Black Friday. With travel types and all years selected, each point averages the available years; its tooltip shows how many dates contribute.';
    $('pattern-coverage').textContent = `Source dates: ${data.meta.first_date} to ${data.meta.last_date}, using America/New_York local time. ${data.meta.observed_dates} dates have treatment records. Dates without treatment records are not counted as zero. An observed date does not guarantee a complete day of collection. The exclusion checkbox covers only the three named holidays, not every public holiday.`;
    renderSvg(series, offsets, axisLabel);
    let table = '<table><thead><tr><th>Day</th>'+series.map(s=>`<th>${esc(s.label)} trips</th><th>Dates</th>`).join('')+'</tr></thead><tbody>';
    offsets.forEach((x,i) => {table += `<tr><th>${esc(axisLabel(x))}</th>`+series.map(s=>`<td>${s.points[i].y === null ? 'No data' : fmt(s.points[i].y)}</td><td>${s.points[i].n}</td>`).join('')+'</tr>';});
    $('pattern-table').innerHTML = table+'</tbody></table>';
    window.weekdayWeekendState = {view, compare:compareModes?'modes':'years', series, chartYears};
  }

  function renderSvg(series, offsets, axisLabel) {
    const width=1100, height=view==='week'?440:520, margin={left:90,right:30,top:24,bottom:view==='week'?60:145};
    const w=width-margin.left-margin.right, h=height-margin.top-margin.bottom;
    const max=Math.max(1,...series.flatMap(s=>s.points.map(p=>p.y||0)));
    const rough=max/4, magnitude=10**Math.floor(Math.log10(rough));
    const step=[1,2,2.5,5,10].map(n=>n*magnitude).find(n=>n>=rough);
    const top=Math.ceil(max/step)*step;
    const x=v=>margin.left+(v-offsets[0])/(offsets.length-1)*w, y=v=>margin.top+h*(1-v/top);
    let svg=`<svg viewBox="0 0 ${width} ${height}" role="img" aria-labelledby="pattern-svg-title pattern-svg-desc"><title id="pattern-svg-title">${esc($('pattern-chart-title').textContent)}</title><desc id="pattern-svg-desc">${esc($('pattern-chart-subtitle').textContent)}. Full values are available in View the chart data.</desc>`;
    if(view==='week') svg+=`<rect x="${x(4.5)}" y="${margin.top}" width="${width-margin.right-x(4.5)}" height="${h}" fill="#f0f4f8"/>`;
    for(let v=0;v<=top+step/10;v+=step) svg+=`<line x1="${margin.left}" x2="${width-margin.right}" y1="${y(v)}" y2="${y(v)}" stroke="#dce5ed"/><text x="${margin.left-14}" y="${y(v)+5}" text-anchor="end" class="chart-tick">${fmt(v)}</text>`;
    svg+=`<text transform="translate(20 ${margin.top+h/2}) rotate(-90)" text-anchor="middle" class="chart-axis">${view==='week'?'Average daily trips':'Daily trips'}</text>`;
    if(view!=='week') svg+=`<line x1="${x(0)}" x2="${x(0)}" y1="${margin.top}" y2="${margin.top+h}" stroke="#b78940" stroke-dasharray="5 5"/>`;
    offsets.forEach(v=>{const label=axisLabel(v), xx=x(v), yy=margin.top+h+27;svg+=`<text x="${xx}" y="${yy}" text-anchor="${view==='week'?'middle':'end'}" ${view==='week'?'':`transform="rotate(-43 ${xx} ${yy})"`} class="chart-tick">${esc(label)}</text>`;});
    series.forEach(s=>{
      let path='', connected=false;
      s.points.forEach(p=>{if(p.y===null){connected=false;return;}path+=(connected?'L':'M')+x(p.x)+','+y(p.y)+' ';connected=true;});
      svg+=`<path d="${path}" stroke="${s.color}" fill="none" stroke-width="3" stroke-linejoin="round"/>`;
      s.points.filter(p=>p.y!==null).forEach(p=>{
        const label=`${s.label}, ${axisLabel(p.x)}: ${fmt(p.y)} trips, ${p.n} observed date${p.n===1?'':'s'}${view==='week'?'':', '+p.dates.join(', ')}`;
        svg+=`<circle cx="${x(p.x)}" cy="${y(p.y)}" r="5" fill="${s.color}" stroke="white" stroke-width="1.5" tabindex="0" data-tip="${esc(label)}" aria-label="${esc(label)}"><title>${esc(label)}</title></circle>`;
      });
    });
    $('pattern-chart').innerHTML=svg+'</svg><div class="pattern-tooltip" role="status" hidden></div>';
    const tip=$('pattern-chart').querySelector('.pattern-tooltip');
    $('pattern-chart').querySelectorAll('circle').forEach(c=>{
      const show=()=>{tip.textContent=c.dataset.tip;tip.hidden=false;};
      const hide=()=>{if(!$('pattern-chart').querySelector('circle:focus')) tip.hidden=true;};
      c.addEventListener('pointerenter',show);c.addEventListener('focus',show);
      c.addEventListener('pointerleave',hide);c.addEventListener('blur',hide);
    });
  }
  document.querySelectorAll('[data-view]').forEach(button=>button.addEventListener('click',()=>{
    view=button.dataset.view;
    document.querySelectorAll('[data-view]').forEach(b=>b.setAttribute('aria-pressed',String(b===button)));
    draw();
  }));
  ['pattern-compare','pattern-mode','pattern-year','pattern-exclude'].forEach(id=>$(id).addEventListener('change',draw));
  draw();
})();
