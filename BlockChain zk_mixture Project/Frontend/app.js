const API_URL = 'http://127.0.0.1:5000/api';

function switchTab(tabId) {
    document.querySelectorAll('.tab-content').forEach(tab => tab.classList.remove('active'));
    document.getElementById(tabId).classList.add('active');
    if (tabId === 'merkle-tab') {
        updateDropdownAndTree();
    }
}

async function executeDeposit() {
    const secret = document.getElementById('dep-secret').value;
    const nullifier = document.getElementById('dep-nullifier').value;
    const response = await fetch(`${API_URL}/deposit`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, nullifier })
    });
    const data = await response.json();
    document.getElementById('deposit-output').innerText = JSON.stringify(data, null, 2);
    fetchPoolData();
}

async function seedFakeDeposits() {
    for (let i = 1; i <= 9; i++) {
        await fetch(`${API_URL}/deposit`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ secret: `fakeSecret_${i}`, nullifier: `fakeNullifier_${i}` })
        });
    }
    document.getElementById('deposit-output').innerText = "Successfully seeded 9 fake user deposits!\nAnonymity Pool Set updated to 10 nodes.";
    fetchPoolData();
}

async function fetchPoolData() {
    const response = await fetch(`${API_URL}/tree-data`);
    if (!response.ok) return;
    const data = await response.json();
    const listElement = document.getElementById('pool-list');
    listElement.innerHTML = "";
    data.leaves.forEach((leaf, index) => {
        listElement.innerHTML += `Leaf [${index}]: ${leaf.substring(0, 24)}...\n`;
    });
}

async function updateDropdownAndTree() {
    const response = await fetch(`${API_URL}/tree-data`);
    if (!response.ok) return;
    const data = await response.json();
    const select = document.getElementById('leaf-select');
    select.innerHTML = "";
    data.leaves.forEach((_, idx) => {
        select.innerHTML += `<option value="${idx}">Leaf Index ${idx}</option>`;
    });
}

async function generateMerkleTreeVisual() {
    const response = await fetch(`${API_URL}/tree-data`);
    if (!response.ok) return;
    const data = await response.json();
    document.getElementById('merkle-output').innerText = `Current Merkle Root:\n${data.root}`;

    const treeData = {
        name: data.root.substring(0, 6) + "...",
        children: [
            { name: "L1" },
            { name: "L2" }
        ]
    };

    document.getElementById('tree-canvas').innerHTML = "";
    const margin = {top: 20, right: 90, bottom: 30, left: 90},
          width = 600 - margin.left - margin.right,
          height = 250 - margin.top - margin.bottom;

    const svg = d3.select("#tree-canvas").append("svg")
        .attr("width", "100%")
        .attr("height", "100%")
        .append("g")
        .attr("transform", "translate(" + margin.left + "," + margin.top + ")");

    const treemap = d3.tree().size([width, height]);
    let nodes = d3.hierarchy(treeData, d=>(d.children));
    nodes = treemap(nodes);

    svg.selectAll(".link")
        .data(nodes.descendants().slice(1))
        .enter().append("path")
        .attr("class", "link")
        .attr("d", d => "M" + d.x + "," + d.y + "C" + d.x + "," + (d.y + d.parent.y) / 2 + " " + d.parent.x + "," + (d.y + d.parent.y) / 2 + " " + d.parent.x + "," + d.parent.y);

    const node = svg.selectAll(".node")
        .data(nodes.descendants())
        .enter().append("g")
        .attr("class", d => "node" + (d.children ? " node--internal" : " node--leaf"))
        .attr("transform", d => "translate(" + d.x + "," + d.y + ")");

    node.append("circle").attr("r", 10);
    node.append("text").attr("dy", ".35em").attr("y", d => d.children ? -20 : 20).style("text-anchor", "middle").text(d => d.data.name);
}

async function executeWithdrawal() {
    const secret = document.getElementById('wit-secret').value;
    const nullifier = document.getElementById('wit-nullifier').value;
    const recipient = document.getElementById('wit-recipient').value;
    
    const response = await fetch(`${API_URL}/withdraw`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ secret, nullifier, recipient })
    });
    const data = await response.json();
    document.getElementById('withdrawal-output').innerText = data.message;
    if (data.proof_artifact) {
        document.getElementById('proof-artifact').innerText = JSON.stringify(data.proof_artifact, null, 2);
    }
}

async function runZKP(cheatValue) {
    const pin = document.getElementById('zkp-pin').value;
    const rounds = document.getElementById('zkp-rounds').value;
    const response = await fetch(`${API_URL}/colorblind-demo`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin, cheat: cheatValue, rounds: rounds })
    });
    const data = await response.json();
    document.getElementById('rate-label').innerText = `Success Rate: ${data.success_rate}%`;
    
    let log = "";
    data.results.forEach(r => {
        log += `Round ${r.round}: Challenge [${r.challenge}] -> Response Match: ${r.success}\n`;
    });
    document.getElementById('zkp-output').innerText = log;
}