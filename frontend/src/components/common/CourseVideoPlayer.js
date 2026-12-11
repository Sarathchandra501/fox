import React from 'react';
import { ExternalLink, Film } from 'lucide-react';
import api from '../../services/api';

function resolveEmbedInfo(video) {
  if (!video) return { kind: 'none' };

  if (video.sourceType === 'UPLOAD') {
    const token = localStorage.getItem('digifox_token') || '';
    const rootBase = (api.defaults.baseURL || '/api/v1').replace(/\/api\/v1\/?$/, '');
    const streamPath = video.streamUrl || `/api/v1/courses/${video.courseId}/videos/${video.id}/stream`;
    const sep = streamPath.includes('?') ? '&' : '?';
    return {
      kind: 'video',
      src: `${rootBase}${streamPath}${token ? `${sep}token=${encodeURIComponent(token)}` : ''}`
    };
  }

  const url = (video.videoUrl || video.streamUrl || '').trim();
  if (!url) return { kind: 'none' };

  const ytMatch = url.match(/(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/i);
  if (ytMatch) {
    return { kind: 'iframe', src: `https://www.youtube.com/embed/${ytMatch[1]}?rel=0` };
  }

  const vimeoMatch = url.match(/vimeo\.com\/(?:video\/)?(\d+)/i);
  if (vimeoMatch) {
    return { kind: 'iframe', src: `https://player.vimeo.com/video/${vimeoMatch[1]}` };
  }

  const driveMatch = url.match(/drive\.google\.com\/file\/d\/([^/]+)/i);
  if (driveMatch) {
    return { kind: 'iframe', src: `https://drive.google.com/file/d/${driveMatch[1]}/preview` };
  }

  if (/\.(mp4|webm|ogg|ogv|mov|m4v)(\?.*)?$/i.test(url)) {
    return { kind: 'video', src: url };
  }

  return { kind: 'external', src: url };
}

const CourseVideoPlayer = ({ video, emptyMessage = 'Select a lecture to start watching.' }) => {
  if (!video) {
    return (
      <div className="aspect-video w-full rounded-2xl bg-[#041221]/90 border border-white/10 flex flex-col items-center justify-center text-center p-6 space-y-2">
        <Film className="w-10 h-10 text-slate-500" />
        <p className="text-xs sm:text-sm text-slate-400">{emptyMessage}</p>
      </div>
    );
  }

  const info = resolveEmbedInfo(video);

  if (info.kind === 'video') {
    return (
      <video
        key={info.src}
        controls
        controlsList="nodownload"
        preload="metadata"
        className="w-full aspect-video rounded-2xl bg-black border border-white/15 shadow-xl"
        src={info.src}
      >
        Your browser does not support HTML5 video playback.
      </video>
    );
  }

  if (info.kind === 'iframe') {
    return (
      <iframe
        key={info.src}
        src={info.src}
        title={video.title || 'Course Lecture Video'}
        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
        allowFullScreen
        className="w-full aspect-video rounded-2xl bg-black border border-white/15 shadow-xl"
      />
    );
  }

  return (
    <div className="aspect-video w-full rounded-2xl bg-[#041221]/90 border border-white/15 flex flex-col items-center justify-center text-center p-6 space-y-3">
      <Film className="w-10 h-10 text-[#e0a648]" />
      <div className="text-sm font-bold text-white">{video.title}</div>
      <a
        href={info.src}
        target="_blank"
        rel="noopener noreferrer"
        className="btn-sheen inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#C68A2B] hover:bg-[#d89935] text-slate-950 text-xs font-bold transition"
      >
        Open Lecture Resource <ExternalLink className="w-3.5 h-3.5" />
      </a>
    </div>
  );
};

export default CourseVideoPlayer;
