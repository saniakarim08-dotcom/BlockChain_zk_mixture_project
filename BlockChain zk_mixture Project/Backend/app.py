from flask import Flask, request, jsonify
from flask_cors import CORS
import hashlib
from merkle_tree import MerkleTree, verify_proof, sha256
from zkp_protocols import run_color_blind_protocol

app = Flask(__name__)
CORS(app)

commitments_pool = []
spent_nullifiers = set()
merkle_tree = None

@app.route('/api/deposit', methods=['POST'])
def deposit():
    global merkle_tree
    data = request.json
    secret = data.get('secret')
    nullifier = data.get('nullifier')
    
    commitment = sha256(secret + nullifier)
    commitments_pool.append(commitment)
    
    merkle_tree = MerkleTree(commitments_pool)
    
    return jsonify({
        "status": "success",
        "commitment": commitment,
        "pool_size": len(commitments_pool),
        "root": merkle_tree.get_root()
    })

@app.route('/api/tree-data', methods=['GET'])
def get_tree_data():
    if not merkle_tree:
        return jsonify({"error": "No deposits yet"}), 400
    return jsonify({
        "leaves": commitments_pool,
        "root": merkle_tree.get_root()
    })

@app.route('/api/withdraw', methods=['POST'])
def withdraw():
    global merkle_tree
    data = request.json
    secret = data.get('secret')
    nullifier = data.get('nullifier')
    recipient = data.get('recipient')
    
    commitment = sha256(secret + nullifier)
    nullifier_hash = sha256(nullifier)
    
    if nullifier_hash in spent_nullifiers:
        return jsonify({"status": "failed", "message": "Error: Double spend detected! Nullifier already used."}), 400
        
    if commitment not in commitments_pool:
        return jsonify({"status": "failed", "message": "Invalid Secret or Nullifier. Commitment not found in tree."}), 400
        
    leaf_index = commitments_pool.index(commitment)
    proof = merkle_tree.generate_proof(leaf_index)
    root = merkle_tree.get_root()
    
    is_valid = verify_proof(commitment, proof, root)
    
    if is_valid:
        spent_nullifiers.add(nullifier_hash)
        return jsonify({
            "status": "success",
            "message": f"Successfully withdrawn to {recipient}!",
            "proof_artifact": {
                "root": root,
                "nullifierHash": nullifier_hash,
                "proof_path": proof
            }
        })
    return jsonify({"status": "failed", "message": "ZK Proof verification failed."}), 400

@app.route('/api/colorblind-demo', methods=['POST'])
def colorblind_demo():
    data = request.json
    pin = data.get('pin', '1234')
    cheat = data.get('cheat', False)
    rounds = int(data.get('rounds', 100))
    
    res = run_color_blind_protocol(pin, rounds, cheat)
    return jsonify(res)

if __name__ == '__main__':
    app.run(debug=True, port=5000)