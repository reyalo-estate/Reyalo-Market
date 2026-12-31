'use client';
import {useText} from '../../components/Language';

import { whatsappUrl } from '../../lib/contact.js';

import { useState } from 'react';
import { topics, results } from './topics';
import s from './faq.module.css';

export default function Questions() {
  const tr=useText();
  const [topic,setTopic] = useState('');
  const [query,setQuery] = useState('');
  const matches = results(topic,query,tr);
  function choose(name) {
    setTopic(name);
    setQuery('');
  }
  return <div className={s.page}>
    <section className={s.hero}>
      <div className={s.eyebrow}>{tr("Reyalo Market · Help centre")}</div>
      <h1>{tr("Frequently asked questions")}</h1>
      <label className={s.search}>
        <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <circle cx="10" cy="10" r="7"/><path d="m15 15 7 7"/>
        </svg>
        <input type="search" aria-label={tr("Search FAQs")} value={query} placeholder={tr("Search for a topic, like delivery or WhatsApp")} onChange={e=>{setTopic('');setQuery(e.target.value);}}/>
      </label>
      <svg className={s.art} viewBox="0 0 280 200" aria-hidden="true">
        <circle cx="145" cy="106" r="98" fill="#ffffff0c" stroke="#ffffff40"/>
        <circle cx="145" cy="106" r="81" fill="#ffffff12" stroke="#ffffff35"/>
        <path fill="#cfff92" d="M59 37h96q26 0 26 26v48q0 25-26 25H99l-38 26v-26q-28 0-28-25V63q0-26 26-26"/>
        <path d="M89 74c1-24 41-21 37 0-2 11-19 10-19 22m0 15v1" fill="none" stroke="#086037" strokeWidth="10" strokeLinecap="round"/>
        <path fill="#fff" d="M158 99h69q20 0 20 20v24q0 18-18 18v19l-29-19h-42q-19 0-19-19v-23q0-20 19-20"/>
        {[172,193,214].map(x=><circle key={x} cx={x} cy="131" r="5" fill="#248244"/>)}
        <path fill="#d5ff95" d="M224 28q0 20 19 20-19 0-19 20 0-20-19-20 19 0 19-20M18 115q0 12 12 12-12 0-12 12 0-12-12-12 12 0 12-12"/>
      </svg>
    </section>
    <div className={s.layout}>
      <aside>
        <h2>{tr("Browse topics")}</h2>
        <div className={s.tabs}>
          {[{name:'',items:results('','')},...topics].map(group=>
            <button key={group.name} aria-pressed={topic===group.name} onClick={()=>choose(group.name)}>
              {tr(group.name||'All questions')}<span>{group.items.length}</span>
            </button>)}
        </div>
      </aside>
      <section className={s.answers}>
        <div className={s.row}><h2>{query.trim()?tr('Search results'):tr(topic||'All questions')}</h2>
          <span role="status">{matches.length} {matches.length===1?tr('question'):tr('questions')}</span>
        </div>
        {matches.map(({topic:group,item:[question,answer,url,label]})=>
          <details key={question}>
            <summary>{tr(question)}</summary>
            <div><small>{tr(group)}</small><p>{tr(answer)}</p>{url&&<a href={url}>{tr(label)} →</a>}</div>
          </details>)}
        {!matches.length&&<div className={s.empty}><p>{tr("No matches. Try “cart”, “delivery” or “vendor”.")}</p><button onClick={()=>choose('')}>{tr("Show all questions")}</button></div>}
      </section>
    </div>
    <section className={s.help}>
      <div><h2>{tr("Still have a question?")}</h2><p>{tr("Chat with Reyalo Market on WhatsApp.")}</p></div>
      <a href={whatsappUrl} target="_blank" rel="noopener noreferrer">{tr("Ask on WhatsApp ↗")}</a>
    </section>
  </div>;
}

