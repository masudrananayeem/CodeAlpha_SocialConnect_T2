import { api } from '../api.js';
import { state } from '../state.js';
import { icon } from '../icons.js';
import { esc, avatar, toast, $ } from '../utils.js';

const MAX = 500;

export function composerHtml() {
  const first = esc(state.user.display_name.split(' ')[0]);
  return `
  <form class="card composer" id="composer">
    ${avatar(state.user)}
    <div class="composer-body">
      <textarea name="content" rows="1" placeholder="What's on your mind, ${first}?" aria-label="Create a post"></textarea>
      <div class="composer-extra">
        <div class="preview hidden"><img alt="Selected image preview" /><button type="button" class="icon-btn" aria-label="Remove image">${icon('x', 18)}</button></div>
        <div class="composer-bar">
          <label class="file-btn">${icon('image', 20)} Photo<input type="file" name="image" accept="image/png,image/jpeg,image/webp,image/gif" /></label>
          <span class="counter">0/${MAX}</span>
          <button class="btn sm" disabled>Post</button>
        </div>
      </div>
    </div>
  </form>`;
}

export function bindComposer(onCreated) {
  const form = $('#composer');
  const text = $('textarea', form);
  const counter = $('.counter', form);
  const file = $('input[type=file]', form);
  const preview = $('.preview', form);
  const submit = $('.composer-bar .btn', form);

  const grow = () => { text.style.height = 'auto'; text.style.height = Math.min(text.scrollHeight, 260) + 'px'; };
  const refresh = () => {
    const n = text.value.length;
    counter.textContent = `${n}/${MAX}`;
    counter.className = 'counter' + (n > MAX ? ' over' : n > MAX - 40 ? ' warn' : '');
    submit.disabled = n > MAX || (!text.value.trim() && !file.files[0]);
  };
  const clearImage = () => { file.value = ''; preview.classList.add('hidden'); refresh(); };

  text.addEventListener('focus', () => form.classList.add('open'));
  text.addEventListener('input', () => { grow(); refresh(); });
  file.addEventListener('change', () => {
    const f = file.files[0];
    if (!f) return;
    if (f.size > 3 * 1024 * 1024) { clearImage(); return toast('Image is too large (max 3 MB)', 'error'); }
    $('img', preview).src = URL.createObjectURL(f);
    preview.classList.remove('hidden');
    form.classList.add('open');
    refresh();
  });
  $('.preview button', form).addEventListener('click', clearImage);

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    submit.disabled = true;
    try {
      const { post } = await api('/posts', { method: 'POST', form: new FormData(form) });
      form.reset(); grow(); clearImage(); form.classList.remove('open');
      onCreated(post);
      toast('Posted!');
    } catch (err) {
      toast(err.message, 'error');
      refresh();
    }
  });
  refresh();
  return text;
}
