import React from "react";
import "./additional-pages.css";

const departments = [
  ["Executive Management","Company strategy, governance, leadership, approvals and accountability."],
  ["Film Production","Film development, pre-production, production, post-production and co-productions."],
  ["Creative Development","Screenwriting, story research, concepts, intellectual property and project packaging."],
  ["Creative Media Services","Photography, videography, events, corporate content and visual campaigns."],
  ["Business Development","New business models, clients, commercial services and growth initiatives."],
  ["International Relations & Partnerships","Sponsors, investors, studios, institutions and international collaborators."],
  ["Marketing & Communications","Brand identity, publicity, social media, campaigns and company communications."],
  ["Distribution & Film Markets","Film sales, licensing, screenings, distribution strategy and market relationships."],
  ["Opportunity Development","Funding research, grants, tenders, calls for projects and partnership opportunities."],
  ["Finance & Administration","Budget planning, financial records, procurement, documentation and administration."],
  ["Human Resources & Talent Development","Staff coordination, recruitment, training, performers and creative talent."],
  ["Technology & Innovation","Website, digital tools, production technology, data and workflow improvement."]
];

function PageHeading({eyebrow,title,subtitle}) {
  return <header className="additional-heading"><span className="section-label">{eyebrow}</span><h1>{title}</h1>{subtitle&&<p>{subtitle}</p>}</header>;
}
function DepartmentsPage(){
  return <section className="additional-page">
    <PageHeading eyebrow="2944KNIGHT LTD · OUR ORGANIZATION" title={<>One company. <em>Many capabilities.</em></>} subtitle="Our departments bring creative production, business development and international collaboration together. This is our organizational framework; team assignments may evolve as the company grows."/>
    <div className="additional-card-grid">{departments.map(([name,description],i)=><article className="additional-card department-card" key={name}><span className="additional-index">{String(i+1).padStart(2,"0")}</span><h2>{name}</h2><p>{description}</p></article>)}</div>
    <p className="additional-note">Department names describe the company's operating functions. They do not imply that every department currently has a separate employee or manager.</p>
    <a className="primary-btn" href="#partners">Discuss collaboration <span aria-hidden="true">↗</span></a>
  </section>;
}
function NewsPage({items}){
  return <section className="additional-page">
    <PageHeading eyebrow="2944KNIGHT LTD · NEWSROOM" title={<>Company news & <em>stories.</em></>} subtitle="Announcements, production updates, company developments and stories from our creative work."/>
    {items.length?<div className="additional-news-grid">{items.map(item=><article className="additional-news-card" key={item.id}>
      {item.image_url&&<img src={item.image_url} alt="" loading="lazy"/>}
      <div className="additional-news-copy"><span className="additional-date">{item.created_at?new Date(item.created_at).toLocaleDateString(undefined,{year:"numeric",month:"long",day:"numeric"}):"2944KNIGHT LTD"}</span><h2>{item.title}</h2>{item.summary&&<p>{item.summary}</p>}{item.body&&<details><summary>Read story</summary><p className="additional-story-body">{item.body}</p></details>}</div>
    </article>)}</div>:<div className="additional-empty"><h2>Our newsroom is preparing its first stories.</h2><p>Company announcements and production updates approved for publication will appear here.</p></div>}
    <a className="outline-btn" href="#contact">Send us a story enquiry</a>
  </section>;
}
function LibraryPage({items}){
  return <section className="additional-page">
    <PageHeading eyebrow="2944KNIGHT LTD · DIGITAL LIBRARY" title={<>Books, ideas & <em>new voices.</em></>} subtitle="Discover e-books, novels and written works shared by 2944KNIGHT LTD and approved contributors."/>
    {items.length?<div className="additional-book-grid">{items.map(book=><article className="additional-book-card" key={book.id}>
      {book.cover_url?<img src={book.cover_url} alt={book.title+" cover"} loading="lazy"/>:<div className="additional-book-placeholder">2944<br/>KNIGHT</div>}
      <div><h2>{book.title}</h2>{book.author&&<span className="additional-date">By {book.author}</span>}{book.description&&<p>{book.description}</p>}{book.book_url&&<a className="primary-btn" href={book.book_url} target="_blank" rel="noreferrer">Read / download <span aria-hidden="true">↗</span></a>}</div>
    </article>)}</div>:<div className="additional-empty"><h2>The library is growing.</h2><p>Approved e-books, novels and digital publications will be featured here as they are released.</p></div>}
    <p className="additional-note">Only publications approved for public release are displayed. Copyright remains with the respective rights holders unless otherwise agreed in writing.</p>
    <a className="outline-btn" href="#contact">Ask about publishing with us</a>
  </section>;
}
function ContactPage(){
  return <section className="additional-page">
    <PageHeading eyebrow="2944KNIGHT LTD · RWANDA" title={<>Let's start a <em>conversation.</em></>} subtitle="Contact our team about film production, creative services, project proposals, partnerships or general enquiries."/>
    <div className="additional-contact-grid">
      <article className="additional-card"><h2>General enquiries</h2><p>For company information and business enquiries.</p><a href="mailto:2944knight@gmail.com">2944knight@gmail.com</a></article>
      <article className="additional-card"><h2>Call our team</h2><p>Speak with 2944KNIGHT LTD.</p><a href="tel:+250792352401">+250 792 352 401</a></article>
      <article className="additional-card"><h2>WhatsApp</h2><p>Send a direct message to discuss your request.</p><a href="https://wa.me/250781328017" target="_blank" rel="noreferrer">Message us on WhatsApp ↗</a></article>
      <article className="additional-card"><h2>Service bookings</h2><p>Request photography, videography or event coverage.</p><a href="#services">Request a quotation ↗</a></article>
      <article className="additional-card"><h2>Partnerships</h2><p>Discuss sponsorship, co-production, distribution or collaboration.</p><a href="#partners">Submit a partnership enquiry ↗</a></article>
      <article className="additional-card"><h2>Our location</h2><p>Rwanda · Serving local and international clients and partners.</p><span>Republic of Rwanda</span></article>
    </div>
    <div className="additional-contact-band"><h2>FROM RWANDA TO THE WORLD.</h2><p>Stories. Creativity. Partnerships. Opportunities.</p><a className="primary-btn" href="mailto:2944knight@gmail.com">Email 2944KNIGHT LTD ↗</a></div>
  </section>;
}
function PolicyPage({type}){
  const privacy=type==="privacy";
  return <section className="additional-page policy-page">
    <PageHeading eyebrow="2944KNIGHT LTD · WEBSITE INFORMATION" title={privacy?<>Privacy <em>notice.</em></>:<>Terms of <em>use.</em></>} subtitle={privacy?"How information submitted through this website is handled.":"Conditions for using this website and its public content."}/>
    {privacy?<><h2>Information we may receive</h2><p>Depending on how you use the website, we may receive contact details and messages submitted through service enquiries, partnership forms, account registration, access requests or publication submissions.</p><h2>How information is used</h2><p>We use submitted information to respond to enquiries, review service requests, administer authorized website accounts, assess partnership proposals and manage approved public content.</p><h2>Storage and access</h2><p>Website records are processed through the services configured for this website, including Supabase. Access to private records is restricted by account permissions. Publicly published material may be visible to anyone.</p><h2>Your choices</h2><p>Please avoid submitting passwords, bank details, confidential scripts or sensitive personal information through public forms. To ask about your submitted information or request a correction, contact <a href="mailto:2944knight@gmail.com">2944knight@gmail.com</a>.</p><h2>Third-party services</h2><p>Links to social networks, video platforms and other external websites are governed by those providers' own terms and privacy practices.</p><p className="additional-note">This notice describes the website's intended information practices and should be reviewed against the company's actual data handling and applicable law before being treated as a final legal policy.</p></>:<><h2>Website content</h2><p>Text, images, logos, films, artwork and other materials are provided for information and presentation. Unless otherwise stated, they may not be copied, republished, sold or used commercially without permission from the relevant rights holder.</p><h2>Project information</h2><p>Project descriptions may refer to concepts, scripts, works in development, completed productions or released works. A project listing is not a promise of availability, investment return, distribution or partnership.</p><h2>Enquiries and submissions</h2><p>Submitting a service or partnership enquiry does not create a contract, employment relationship, investment agreement or financial commitment. Any collaboration must be confirmed in a separate written agreement signed by authorized parties.</p><h2>External links</h2><p>External websites and platforms are provided for convenience. 2944KNIGHT LTD does not control their content or policies.</p><h2>Contact</h2><p>Questions about these terms may be sent to <a href="mailto:2944knight@gmail.com">2944knight@gmail.com</a>.</p></>}
    <a className="outline-btn" href="#home">Back to homepage</a>
  </section>;
}
export default function AdditionalPages({page,news=[],ebooks=[]}) {
  if(page==="departments") return <DepartmentsPage/>;
  if(page==="news") return <NewsPage items={news}/>;
  if(page==="library") return <LibraryPage items={ebooks}/>;
  if(page==="contact") return <ContactPage/>;
  if(page==="privacy") return <PolicyPage type="privacy"/>;
  if(page==="terms") return <PolicyPage type="terms"/>;
  return null;
}
