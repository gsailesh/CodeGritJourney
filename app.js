const posts = [
  {
    id: '01_EDA',
    title: 'Dissecting Turbofan Engine Failures: An Exploratory Data Analysis',
    date: 'April 2026',
    summary: 'A deep dive into the NASA C-MAPSS dataset to predict Remaining Useful Life.',
    file: '2026/April/01_EDA.md'
  },
  {
    id: '00_Prelude',
    title: 'CodeGrit Prelude: The Idea',
    date: 'April 2026',
    summary: 'Why I started CodeGrit: building a coding muscle in the era of agentic coding.',
    file: '2026/April/00_Prelude.md'
  }
];

const homeView = document.getElementById('home-view');
const postView = document.getElementById('post-view');
const postList = document.getElementById('post-list');
const contentEl = document.getElementById('content');
const logoBtn = document.getElementById('logo');
const homeBtn = document.getElementById('home-link');
const backBtn = document.getElementById('back-btn');

function renderPostList() {
  postList.innerHTML = '';
  posts.forEach(post => {
    const card = document.createElement('div');
    card.className = 'post-card';
    card.innerHTML = `
      <h2>${post.title}</h2>
      <p style="margin-bottom: 0.5rem; color: #60a5fa; font-size: 0.85rem;">${post.date}</p>
      <p>${post.summary}</p>
    `;
    card.addEventListener('click', () => {
      window.location.hash = post.id;
    });
    postList.appendChild(card);
  });
}

async function loadPost(postId) {
  const post = posts.find(p => p.id === postId);
  if (!post) {
    contentEl.innerHTML = '<h1>404 - Post not found</h1>';
    return;
  }
  
  contentEl.innerHTML = '<p>Loading...</p>';
  try {
    const response = await fetch(post.file);
    if (!response.ok) throw new Error('Network response was not ok');
    
    let markdown = await response.text();
    // Fix image paths to be relative for the web (as they are relative to the MD file)
    markdown = markdown.replace(/\]\(images\//g, '](2026/April/images/');
    
    const rawHtml = marked.parse(markdown);
    const cleanHtml = DOMPurify.sanitize(rawHtml);
    contentEl.innerHTML = cleanHtml;
  } catch (error) {
    console.error('Error loading post:', error);
    contentEl.innerHTML = '<h1>Error loading post</h1><p>Could not fetch the markdown file.</p>';
  }
}

function handleRoute() {
  const hash = window.location.hash.slice(1);
  if (hash === 'posts') {
    postView.style.display = 'none';
    homeView.style.display = 'block';
    renderPostList();
  } else if (hash) {
    homeView.style.display = 'none';
    postView.style.display = 'block';
    loadPost(hash);
  } else {
    homeView.style.display = 'none';
    postView.style.display = 'block';
    loadPost('00_Prelude');
  }
}

// Event Listeners
window.addEventListener('hashchange', handleRoute);
logoBtn.addEventListener('click', () => { window.location.hash = ''; });
homeBtn.addEventListener('click', (e) => { e.preventDefault(); window.location.hash = 'posts'; });
backBtn.addEventListener('click', () => { window.location.hash = 'posts'; });

// Initialize
renderPostList();
handleRoute();
