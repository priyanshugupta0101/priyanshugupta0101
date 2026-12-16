import fs from 'node:fs';
const token = process.env.GITHUB_TOKEN;
if (!token) { console.log('No GITHUB_TOKEN: renderer will use clearly labelled sample data.'); process.exit(0); }
const config = JSON.parse(fs.readFileSync('profile/config.json','utf8'));
const query = `query($login:String!){ user(login:$login){ followers{totalCount} repositories(first:100,ownerAffiliations:OWNER,privacy:PUBLIC){totalCount nodes{ stargazerCount languages(first:10, orderBy:{field:SIZE,direction:DESC}){edges{size node{name}}}}} contributionsCollection{contributionCalendar{totalContributions weeks{contributionDays{contributionCount date}}} totalCommitContributions totalPullRequestContributions totalIssueContributions}}}`;
const response = await fetch('https://api.github.com/graphql',{method:'POST',headers:{Authorization:`Bearer ${token}`,'Content-Type':'application/json'},body:JSON.stringify({query,variables:{login:config.username}})});
if (!response.ok) throw new Error(`GitHub API returned ${response.status}`);
const body = await response.json();
if (body.errors) throw new Error(JSON.stringify(body.errors));
const u=body.data.user, repos=u.repositories.nodes, langs={};
for(const repo of repos) for(const e of repo.languages.edges) langs[e.node.name]=(langs[e.node.name]||0)+e.size;
const total=Object.values(langs).reduce((a,b)=>a+b,0)||1;
const languagePercentages=Object.fromEntries(Object.entries(langs).map(([k,v])=>[k,Math.round(v/total*1000)/10]));
fs.mkdirSync('profile/data',{recursive:true});
fs.writeFileSync('profile/data/github.json',JSON.stringify({sample:false,followers:u.followers.totalCount,stars:repos.reduce((a,r)=>a+r.stargazerCount,0),repos:u.repositories.totalCount,commits:u.contributionsCollection.totalCommitContributions,pullRequests:u.contributionsCollection.totalPullRequestContributions,issues:u.contributionsCollection.totalIssueContributions,totalContributions:u.contributionsCollection.contributionCalendar.totalContributions,days:u.contributionsCollection.contributionCalendar.weeks.flatMap(w=>w.contributionDays),languages:languagePercentages},null,2));
console.log('Fetched public GitHub profile data.');
