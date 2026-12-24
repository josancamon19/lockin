const options = document.querySelector('.options');
const choices = [...options.querySelectorAll('button')];
const minutes = document.querySelector('#minutes');
const end = document.querySelector('#end');
const localTime = new Intl.DateTimeFormat(undefined, {hour: 'numeric', minute: '2-digit'});

function refresh() {
  const finish = new Date(Date.now() + Number(minutes.value) * 60_000);
  const message = 'Starting now, you’d finish at ' + localTime.format(finish) + '.';
  if (end.textContent !== message) end.textContent = message;
}

for (const button of choices) {
  button.addEventListener('click', () => {
    for (const choice of choices) choice.setAttribute('aria-pressed', String(button === choice));
    minutes.value = button.value;
    document.querySelector('#arc').setAttribute('stroke-dasharray', button.value + ' 120');
    refresh();
  });
}
options.hidden = false;
refresh();
setInterval(refresh, 1000);

const copy = document.querySelector('#copy');
const command = document.querySelector('.command code');
let timer;
copy.hidden = false;
copy.addEventListener('click', async () => {
  clearTimeout(timer);
  try {
    await navigator.clipboard.writeText(command.textContent);
    copy.textContent = 'Copied';
  } catch {
    const range = document.createRange();
    range.selectNodeContents(command);
    const selection = window.getSelection();
    selection.removeAllRanges();
    selection.addRange(range);
    copy.textContent = 'Press ⌘C';
  }
  timer = setTimeout(() => { copy.textContent = 'Copy'; }, 2200);
});
