const groups = [...document.querySelectorAll('#list section')];
const filters = document.querySelector('#filters');
const choices = [null, ...groups];
function select(group) {
  groups.forEach(item => item.hidden = !!group && item !== group);
  choices.forEach((item, i) => filters.children[i].setAttribute('aria-pressed', item === group));
}
choices.forEach(group => {
  const button = document.createElement('button');
  button.textContent = group ? group.querySelector('h3').textContent : 'All projects';
  button.onclick = () => select(group);
  filters.append(button);
});
select(null);
window.addEventListener('hashchange', () => {
  select(null);
  document.getElementById(location.hash.slice(1))?.scrollIntoView();
});
