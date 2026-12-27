import { ARRIVALS, arrivalDraft } from '../content/arrivals.js';
import { renderPetSprite } from '../art/sprite.js';

export function createArrivalInvitation() {
  const invitation = document.createElement('div');
  invitation.className = 'empty-shelf arrival-invitation';
  const heading = document.createElement('div');
  heading.className = 'arrival-copy';
  heading.innerHTML = '<span class="empty-kicker">Nobody here stays buried</span><h1>Small creatures.<br>Long memories.</h1><p>Move someone in. Feed it, play with it, and keep an eye on the teeth. Nothing here dies properly.</p>';
  const cast = document.createElement('div');
  cast.className = 'arrival-cast';
  function showCast(plush) {
    cast.replaceChildren();
    for (const arrival of ARRIVALS.filter(a => ['teddy','hare'].includes(a.body) === plush)) {
      const draft = arrivalDraft(arrival.id);
      const button = document.createElement('button');
      button.type = 'button'; button.className = 'arrival-resident';
      button.dataset.arrival = arrival.id;
      button.setAttribute('aria-description', 'Customize before moving in.');
      const portrait = document.createElement('span');
      portrait.className = 'arrival-portrait'; portrait.setAttribute('aria-hidden', 'true');
      portrait.append(renderPetSprite({ id: 'arrival-' + arrival.id, art: { creature: draft.creature } }));
      const name = document.createElement('b'); name.textContent = arrival.name;
      const line = document.createElement('span'); line.className = 'arrival-line'; line.textContent = arrival.line;
      const action = document.createElement('span'); action.className = 'arrival-action'; action.textContent = 'Meet ' + arrival.name;
      button.append(portrait, name, ' ', line, ' ', action);
      button.addEventListener('click', () => {
        // A small flourish for the one you picked, then on to the creator.
        window.shelfFx?.burst?.(portrait, 'sparkles');
        window.shelfFx?.haptic?.('tap');
        window.dispatchEvent(new CustomEvent('shelflife:react', { detail: { id: 'arrival-' + arrival.id, kind: 'happy', burst: false } }));
        window.dispatchEvent(new CustomEvent('shelflife:create', { detail: { arrival: arrival.id } }));
      });
      cast.append(button);
    }
  }
  showCast(false);
  const footer = document.createElement('div'); footer.className = 'arrival-footer';
  const create = document.createElement('button'); create.type = 'button'; create.className = 'btn btn-ghost';
  create.textContent = 'Create someone entirely your own';
  create.addEventListener('click', () => document.getElementById('newPetBtn').click());
  const note = document.createElement('p'); note.textContent = 'Free to play. Your shelf saves on this device.';
  const swap = document.createElement('button');
  swap.type = 'button'; swap.className = 'btn btn-ghost';
  swap.textContent = 'Meet the stuffed animals';
  swap.addEventListener('click', () => {
    const plush = cast.classList.toggle('plush-cast');
    swap.textContent = plush ? 'Meet the others' : 'Meet the stuffed animals';
    showCast(plush);
    cast.querySelector('button')?.focus({ preventScroll:true });
  });
  footer.append(swap, create, note);
  invitation.append(heading, cast, footer);
  return invitation;
}
