import { supabase as sb, STORAGE_BUCKET, OWNER_EMAIL } from './supabase.js';

const $ = id => document.getElementById(id);
let user = null;
let editingId = null;
let mediaFile = null;
let coverFile = null;
let mediaObjectUrl = '';
let currentMediaPath = '';
let currentCoverPath = '';
let currentMediaUrl = '';
let currentCoverUrl = '';
let mode = 'login';

function msg(el, text, ok = true) {
  const node = $(el);
  node.textContent = text;
  node.style.color = ok ? '#b8ff4a' : '#ff8f99';
}

function extFor(file, fallback = 'bin') {
  const ext = (file?.name?.split('.').pop() || fallback).toLowerCase().replace(/[^a-z0-9]/g, '');
  return ext || fallback;
}

function publicUrl(path) {
  if (!path) return '';
  return sb.storage.from(STORAGE_BUCKET).getPublicUrl(path).data.publicUrl;
}

async function uploadFile(file, path) {
  const { error } = await sb.storage.from(STORAGE_BUCKET).upload(path, file, {
    upsert: false,
    contentType: file.type || undefined,
    cacheControl: '3600'
  });
  if (error) throw error;
  return path;
}

async function removePaths(paths) {
  const unique = [...new Set(paths.filter(Boolean))];
  if (!unique.length) return;
  const { error } = await sb.storage.from(STORAGE_BUCKET).remove(unique);
  if (error) console.warn('Storage cleanup failed:', error.message);
}

$('loginTab').onclick = () => {
  mode = 'login';
  $('loginTab').className = 'active';
  $('signupTab').className = 'secondary';
  $('authBtn').textContent = 'دخول';
  $('authPassword').autocomplete = 'current-password';
};
$('signupTab').onclick = () => {
  mode = 'signup';
  $('signupTab').className = 'active';
  $('loginTab').className = 'secondary';
  $('authBtn').textContent = 'إنشاء حساب المالك';
  $('authPassword').autocomplete = 'new-password';
};

$('authBtn').onclick = async () => {
  const email = $('authEmail').value.trim().toLowerCase();
  const password = $('authPassword').value;
  if (email !== OWNER_EMAIL) return msg('authMsg', 'هذا الحساب غير مصرح له بإدارة الموقع.', false);
  if (password.length < 6) return msg('authMsg', 'كلمة المرور لازم تكون 6 أحرف على الأقل.', false);
  msg('authMsg', 'جاري المعالجة...');
  try {
    if (mode === 'signup') {
      const { data, error } = await sb.auth.signUp({ email, password });
      if (error) throw error;
      if (data.session) await enter(data.session.user);
      else msg('authMsg', 'تم إنشاء الحساب. افتح رسالة Gmail لتأكيد الحساب إذا كان Email Confirmation مفعّلًا، ثم سجل الدخول.');
    } else {
      const { data, error } = await sb.auth.signInWithPassword({ email, password });
      if (error) throw error;
      await enter(data.user);
    }
  } catch (e) {
    msg('authMsg', e.message || 'حدث خطأ', false);
  }
};

async function enter(u) {
  if ((u.email || '').toLowerCase() !== OWNER_EMAIL) {
    await sb.auth.signOut();
    return msg('authMsg', 'هذا الحساب غير مصرح له.', false);
  }
  user = u;
  $('login').style.display = 'none';
  $('app').style.display = 'block';
  await Promise.all([loadSettings(), loadProjects()]);
}

$('logout').onclick = async () => {
  await sb.auth.signOut();
  location.reload();
};

async function loadSettings() {
  const { data, error } = await sb.from('site_settings').select('*').eq('id', 1).maybeSingle();
  if (error) return msg('settingsMsg', error.message, false);
  const s = data || {};
  $('sName').value = s.site_name || s.name || 'HUSSEIN';
  $('sRole').value = s.role || 'Video Editor & Graphic Designer';
  $('sEmail').value = s.email || OWNER_EMAIL;
  $('sWhatsApp').value = s.whatsapp || '201156262423';
  $('sInstagram').value = s.instagram || 'https://www.instagram.com/ae_hussein/';
  $('logoPreview').src = s.logo_url || 'assets/logo.png';
}

$('sLogo').onchange = () => {
  const f = $('sLogo').files[0];
  if (f) $('logoPreview').src = URL.createObjectURL(f);
};

$('saveSettings').onclick = async () => {
  try {
    const oldRes = await sb.from('site_settings').select('*').eq('id', 1).maybeSingle();
    if (oldRes.error) throw oldRes.error;
    const old = oldRes.data;
    let logoUrl = old?.logo_url || $('logoPreview').src || '';
    let logoPath = old?.logo_path || '';
    const file = $('sLogo').files[0];
    if (file) {
      const path = `branding/logo-${crypto.randomUUID()}.${extFor(file, 'png')}`;
      await uploadFile(file, path);
      logoUrl = publicUrl(path);
      logoPath = path;
    }
    const payload = {
      id: 1,
      site_name: $('sName').value.trim() || 'HUSSEIN',
      role: $('sRole').value.trim() || 'Video Editor & Graphic Designer',
      email: $('sEmail').value.trim() || OWNER_EMAIL,
      whatsapp: $('sWhatsApp').value.replace(/\D/g, ''),
      instagram: $('sInstagram').value.trim(),
      logo_url: logoUrl,
      logo_path: logoPath,
      updated_at: new Date().toISOString()
    };
    const { error } = await sb.from('site_settings').upsert(payload, { onConflict: 'id' });
    if (error) throw error;
    if (file && old?.logo_path && old.logo_path !== logoPath) await removePaths([old.logo_path]);
    $('sLogo').value = '';
    $('logoPreview').src = logoUrl || 'assets/logo.png';
    msg('settingsMsg', 'تم حفظ إعدادات الموقع.');
  } catch (e) {
    msg('settingsMsg', e.message || 'حدث خطأ', false);
  }
};

$('media').onchange = () => {
  mediaFile = $('media').files[0] || null;
  coverFile = null;
  if (!mediaFile) return;
  if (mediaObjectUrl) URL.revokeObjectURL(mediaObjectUrl);
  mediaObjectUrl = URL.createObjectURL(mediaFile);
  const isVideo = mediaFile.type.startsWith('video/');
  $('videoBox').hidden = !isVideo;
  if (isVideo) {
    $('vid').src = mediaObjectUrl;
    $('existingMediaPreview').classList.add('hidden');
  } else {
    $('vid').removeAttribute('src');
    $('vid').load();
    $('existingMediaPreview').src = mediaObjectUrl;
    $('existingMediaPreview').classList.remove('hidden');
  }
};

$('vid').onloadedmetadata = () => {
  $('range').max = $('vid').duration || 0;
  $('range').value = 0;
};
$('range').oninput = () => {
  $('vid').currentTime = Number($('range').value);
};
$('vid').ontimeupdate = () => {
  if (!$('range').matches(':active')) $('range').value = $('vid').currentTime;
};

$('cover').onchange = () => {
  coverFile = $('cover').files[0] || null;
  if (coverFile) {
    $('coverPreview').src = URL.createObjectURL(coverFile);
    $('coverPreview').classList.remove('hidden');
    msg('projectMsg', 'تم اختيار صورة Cover.');
  }
};

$('capture').onclick = async () => {
  const v = $('vid');
  if (!v.videoWidth) return msg('projectMsg', 'شغّل/حمّل الفيديو أولًا ثم اختر Frame.', false);
  try {
    const canvas = document.createElement('canvas');
    canvas.width = v.videoWidth;
    canvas.height = v.videoHeight;
    canvas.getContext('2d').drawImage(v, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(resolve => canvas.toBlob(resolve, 'image/jpeg', 0.92));
    if (!blob) throw new Error('تعذر إنشاء صورة الـCover من هذا الفيديو.');
    coverFile = new File([blob], 'cover.jpg', { type: 'image/jpeg' });
    $('coverPreview').src = URL.createObjectURL(blob);
    $('coverPreview').classList.remove('hidden');
    msg('projectMsg', 'تم أخذ الـFrame الحالي كـCover.');
  } catch (e) {
    msg('projectMsg', e.message || 'تعذر التقاط الـFrame.', false);
  }
};

function resetForm() {
  editingId = null;
  mediaFile = null;
  coverFile = null;
  currentMediaPath = '';
  currentCoverPath = '';
  currentMediaUrl = '';
  currentCoverUrl = '';
  $('media').value = '';
  $('cover').value = '';
  $('title').value = '';
  $('cat').value = '';
  $('desc').value = '';
  $('year').value = '2026';
  $('category').value = 'video';
  $('published').value = 'true';
  $('sortOrder').value = '0';
  $('videoBox').hidden = true;
  $('vid').removeAttribute('src');
  $('vid').load();
  $('existingMediaPreview').classList.add('hidden');
  $('coverPreview').classList.add('hidden');
  $('formTitle').textContent = 'إضافة مشروع جديد';
  $('saveProject').textContent = 'حفظ المشروع';
  $('cancelEdit').classList.add('hidden');
}

$('cancelEdit').onclick = resetForm;

async function saveProject() {
  const title = $('title').value.trim();
  if (!title) return msg('projectMsg', 'اكتب اسم المشروع.', false);
  try {
    const payload = {
      title,
      year: $('year').value.trim() || '2026',
      category: $('category').value,
      cat: $('cat').value.trim() || $('category').value.toUpperCase(),
      description: $('desc').value.trim(),
      published: $('published').value === 'true',
      sort_order: Number.parseInt($('sortOrder').value, 10) || 0,
      updated_at: new Date().toISOString()
    };

    if (!editingId && !mediaFile) throw new Error('اختار فيديو أو صورة أولًا.');

    let old = null;
    if (editingId) {
      const { data, error } = await sb.from('projects').select('*').eq('id', editingId).single();
      if (error) throw error;
      old = data;
    }

    const projectId = editingId || crypto.randomUUID();

    if (mediaFile) {
      const mediaPath = `projects/${projectId}/media-${crypto.randomUUID()}.${extFor(mediaFile)}`;
      await uploadFile(mediaFile, mediaPath);
      payload.media_path = mediaPath;
      payload.media_url = publicUrl(mediaPath);
      payload.media_type = mediaFile.type.startsWith('video/') ? 'video' : 'image';
    } else if (old) {
      payload.media_path = old.media_path;
      payload.media_url = old.media_url;
      payload.media_type = old.media_type;
    }

    if (coverFile) {
      const coverPath = `projects/${projectId}/cover-${crypto.randomUUID()}.jpg`;
      await uploadFile(coverFile, coverPath);
      payload.cover_path = coverPath;
      payload.cover_url = publicUrl(coverPath);
    } else if (old) {
      payload.cover_path = old.cover_path || '';
      payload.cover_url = old.cover_url || '';
    } else if (payload.media_type === 'image') {
      payload.cover_path = payload.media_path;
      payload.cover_url = payload.media_url;
    } else {
      throw new Error('للفيديو اختار Cover أو التقط Frame من الفيديو.');
    }

    if (editingId) {
      const { error } = await sb.from('projects').update(payload).eq('id', editingId);
      if (error) throw error;
      const stale = [];
      if (old.media_path && old.media_path !== payload.media_path) stale.push(old.media_path);
      if (old.cover_path && old.cover_path !== payload.cover_path && old.cover_path !== payload.media_path) stale.push(old.cover_path);
      await removePaths(stale);
      msg('projectMsg', 'تم تعديل المشروع بنجاح.');
    } else {
      payload.id = projectId;
      payload.created_at = new Date().toISOString();
      const { error } = await sb.from('projects').insert(payload);
      if (error) {
        await removePaths([payload.media_path, payload.cover_path]);
        throw error;
      }
      msg('projectMsg', 'تمت إضافة المشروع بنجاح.');
    }

    resetForm();
    await loadProjects();
  } catch (e) {
    msg('projectMsg', e.message || 'حدث خطأ', false);
  }
}
$('saveProject').onclick = saveProject;

function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, m => ({ '&':'&amp;', '<':'&lt;', '>':'&gt;', '"':'&quot;', "'":'&#39;' }[m]));
}

function projectRow(p, index, total) {
  const cover = p.cover_url || p.media_url;
  const status = p.published ? 'Published' : 'Draft';
  return `<div class="item">
    <img src="${esc(cover)}" alt="">
    <div>
      <h3>${esc(p.title)}</h3>
      <div class="meta">${esc(p.cat || p.category)} · ${esc(p.year)} · ${p.media_type === 'video' ? 'VIDEO' : 'IMAGE'} · ${status}</div>
      <div class="meta" style="margin-top:5px">${esc(p.description || '')}</div>
    </div>
    <div class="item-actions">
      <button class="secondary" data-action="preview" data-id="${p.id}">Preview</button>
      <button class="secondary" data-action="up" data-id="${p.id}" ${index === 0 ? 'disabled' : ''}>Move Up</button>
      <button class="secondary" data-action="down" data-id="${p.id}" ${index === total-1 ? 'disabled' : ''}>Move Down</button>
      <button class="secondary" data-action="edit" data-id="${p.id}">Edit</button>
      <button class="danger" data-action="delete" data-id="${p.id}">Delete</button>
    </div>
  </div>`;
}

async function loadProjects() {
  const { data, error } = await sb.from('projects').select('*').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
  if (error) return msg('projectMsg', error.message, false);
  $('projects').innerHTML = data?.length ? data.map((p, i) => projectRow(p, i, data.length)).join('') : '<p>لا توجد مشاريع حتى الآن. أضف أول مشروع من الأعلى.</p>';
}

async function editProject(id) {
  const { data: p, error } = await sb.from('projects').select('*').eq('id', id).single();
  if (error) return msg('projectMsg', error.message, false);
  editingId = id;
  currentMediaPath = p.media_path || '';
  currentCoverPath = p.cover_path || '';
  currentMediaUrl = p.media_url || '';
  currentCoverUrl = p.cover_url || '';
  $('formTitle').textContent = 'تعديل المشروع';
  $('saveProject').textContent = 'حفظ التعديلات';
  $('cancelEdit').classList.remove('hidden');
  $('title').value = p.title || '';
  $('year').value = p.year || '2026';
  $('category').value = p.category || 'video';
  $('cat').value = p.cat || '';
  $('desc').value = p.description || '';
  $('published').value = p.published ? 'true' : 'false';
  $('sortOrder').value = p.sort_order ?? 0;
  $('media').value = '';
  $('cover').value = '';
  $('existingMediaPreview').classList.remove('hidden');
  if (p.media_type === 'video') {
    $('videoBox').hidden = false;
    $('existingMediaPreview').classList.add('hidden');
    $('vid').src = p.media_url;
    $('vid').load();
    $('coverPreview').src = p.cover_url || '';
    $('coverPreview').classList.toggle('hidden', !p.cover_url);
  } else {
    $('videoBox').hidden = true;
    $('existingMediaPreview').src = p.media_url;
    $('coverPreview').src = p.cover_url || p.media_url;
    $('coverPreview').classList.remove('hidden');
  }
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

async function deleteProject(id) {
  if (!confirm('Are you sure you want to delete this project?')) return;
  const { data: p, error } = await sb.from('projects').select('*').eq('id', id).single();
  if (error) return msg('projectMsg', error.message, false);
  const { error: de } = await sb.from('projects').delete().eq('id', id);
  if (de) return msg('projectMsg', de.message, false);
  await removePaths([p.media_path, p.cover_path].filter(Boolean));
  await loadProjects();
  msg('projectMsg', 'تم حذف المشروع.');
}

async function moveProject(id, direction) {
  const { data: rows, error } = await sb.from('projects').select('id,sort_order').order('sort_order', { ascending: true }).order('created_at', { ascending: true });
  if (error) return msg('projectMsg', error.message, false);
  const i = rows.findIndex(r => r.id === id);
  const j = i + direction;
  if (i < 0 || j < 0 || j >= rows.length) return;
  const a = rows[i], b = rows[j];
  const aOrder = a.sort_order, bOrder = b.sort_order;
  const { error: ea } = await sb.from('projects').update({ sort_order: bOrder, updated_at: new Date().toISOString() }).eq('id', a.id);
  if (ea) return msg('projectMsg', ea.message, false);
  const { error: eb } = await sb.from('projects').update({ sort_order: aOrder, updated_at: new Date().toISOString() }).eq('id', b.id);
  if (eb) return msg('projectMsg', eb.message, false);
  await loadProjects();
}

$('projects').addEventListener('click', async e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const id = btn.dataset.id;
  if (btn.dataset.action === 'edit') return editProject(id);
  if (btn.dataset.action === 'delete') return deleteProject(id);
  if (btn.dataset.action === 'up') return moveProject(id, -1);
  if (btn.dataset.action === 'down') return moveProject(id, 1);
  if (btn.dataset.action === 'preview') {
    const { data: p } = await sb.from('projects').select('media_url,media_type,title').eq('id', id).single();
    if (p?.media_url) window.open(p.media_url, '_blank', 'noopener,noreferrer');
  }
});

(async () => {
  const { data: { session } } = await sb.auth.getSession();
  if (session) await enter(session.user);
  sb.auth.onAuthStateChange(async (_event, session) => {
    if (session?.user && !user) await enter(session.user);
  });
})();
