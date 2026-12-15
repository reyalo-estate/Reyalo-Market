const paths = {
 Dashboard:'M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h7v7h-7z',
 Payments:'M3 5h18v14H3zM3 10h18M7 15h4',
 Orders:'M2 3h3l3 13h12l2-10H6M10 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0M20 20a1 1 0 1 1-2 0 1 1 0 1 1 2 0',
 Products:'M12 2l10 5v10l-10 5-10-5V7zM2 7l10 5 10-5M12 12v10M7 5l10 5',
 Categories:'M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6zM12 8v4M5 16v-4h14v4',
 Vendors:'M4 11v10h16V11M2 9l2-6h16l2 6q0 5-5 2-2 3-5 0-3 3-5 0-5 3-5-2ZM9 21v-6h6v6',
 Customers:'M14 7a4 4 0 1 1-8 0 4 4 0 1 1 8 0M2 21v-2a8 6 0 0 1 16 0v2M18 4q6 3 0 7m1 3q4 1 3 7',
 Reports:'M3 3v18h19M8 17v-5m5 5V6m5 11V9',
 Search:'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
 Export:'M12 2v13m-5-5 5 5 5-5M3 15v6h18v-6',
 Bell:'M4 18h16l-2-4V9a6 6 0 0 0-12 0v5zM10 21h4',
 Logout:'M10 3H3v18h7M9 12h12m-5-5 5 5-5 5'
};
export default function Icon({name}) {
 return <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d={paths[name]}/></svg>;
}
