/**
 * AtomSpace - OpenCog-inspired Knowledge Representation System
 * 
 * This implementation creates a hypergraph-based knowledge store that can
 * represent complex relationships between commerce entities with uncertainty
 * and temporal dynamics.
 */

import EventEmitter from 'events';
import { v4 as uuidv4 } from 'uuid';

export class Atom {
  constructor(type, name, truthValue = null, attentionValue = null) {
    this.id = uuidv4();
    this.type = type;
    this.name = name;
    this.truthValue = truthValue || new TruthValue(1.0, 1.0);
    this.attentionValue = attentionValue || new AttentionValue(0, 0, 0);
    this.timestamp = new Date();
    this.incoming = new Set(); // Links pointing to this atom
    this.outgoing = new Set(); // Links this atom points to
  }

  getStrength() {
    return this.truthValue.strength;
  }

  getConfidence() {
    return this.truthValue.confidence;
  }

  updateTruthValue(strength, confidence) {
    this.truthValue = new TruthValue(strength, confidence);
    this.timestamp = new Date();
  }
}

export class Node extends Atom {
  constructor(type, name, truthValue) {
    super(type, name, truthValue);
    this.atomType = 'Node';
  }
}

export class Link extends Atom {
  constructor(type, outgoing = [], truthValue) {
    super(type, null, truthValue);
    this.atomType = 'Link';
    this.outgoing = new Set(outgoing);
    
    // Update incoming sets of target atoms
    for (const atom of outgoing) {
      atom.incoming.add(this);
    }
  }

  getArity() {
    return this.outgoing.size;
  }

  getOutgoingAtom(index) {
    return Array.from(this.outgoing)[index];
  }
}

export class TruthValue {
  constructor(strength = 1.0, confidence = 1.0) {
    this.strength = Math.max(0, Math.min(1, strength)); // Clamp to [0,1]
    this.confidence = Math.max(0, Math.min(1, confidence)); // Clamp to [0,1]
  }

  /**
   * Probabilistic Logic Networks revision rule
   * Combines two truth values using PLN revision
   */
  static revision(tv1, tv2) {
    const k = 1.0; // Confidence scaling factor
    
    const w1 = tv1.confidence / (tv1.confidence + tv2.confidence);
    const w2 = tv2.confidence / (tv1.confidence + tv2.confidence);
    
    const newStrength = w1 * tv1.strength + w2 * tv2.strength;
    const newConfidence = (tv1.confidence + tv2.confidence) / 
                         (tv1.confidence + tv2.confidence + k);
    
    return new TruthValue(newStrength, newConfidence);
  }

  /**
   * PLN deduction rule: A->B, B->C |- A->C
   */
  static deduction(tvAB, tvBC) {
    const strengthAC = tvAB.strength * tvBC.strength;
    const confidenceAC = tvAB.confidence * tvBC.confidence;
    
    return new TruthValue(strengthAC, confidenceAC);
  }

  /**
   * PLN induction rule: A->B, A->C |- B->C
   */
  static induction(tvAB, tvAC) {
    const strengthBC = tvAC.strength;
    const confidenceBC = tvAB.confidence * tvAC.confidence;
    
    return new TruthValue(strengthBC, confidenceBC);
  }
}

export class AttentionValue {
  constructor(sti = 0, lti = 0, vlti = 0) {
    this.sti = sti;   // Short-term importance
    this.lti = lti;   // Long-term importance  
    this.vlti = vlti; // Very long-term importance
  }
}

export class AtomSpace extends EventEmitter {
  constructor(options = {}) {
    super();
    this.atoms = new Map(); // id -> atom
    this.typeIndex = new Map(); // type -> Set of atoms
    this.nameIndex = new Map(); // name -> Set of atoms
    this.predicateIndex = new Map(); // Custom indexing
    this.maxSize = options.maxSize || 1000000;
    this.gcThreshold = options.gcThreshold || 0.8;
    
    // Initialize commerce-specific predicates
    this.initializeCommercePredicates();
  }

  /**
   * Add an atom to the AtomSpace
   */
  addAtom(atom) {
    if (this.atoms.has(atom.id)) {
      return this.atoms.get(atom.id);
    }

    // Check if we need garbage collection
    if (this.atoms.size >= this.maxSize * this.gcThreshold) {
      this.garbageCollect();
    }

    this.atoms.set(atom.id, atom);
    
    // Update type index
    if (!this.typeIndex.has(atom.type)) {
      this.typeIndex.set(atom.type, new Set());
    }
    this.typeIndex.get(atom.type).add(atom);
    
    // Update name index for nodes
    if (atom.name && atom instanceof Node) {
      if (!this.nameIndex.has(atom.name)) {
        this.nameIndex.set(atom.name, new Set());
      }
      this.nameIndex.get(atom.name).add(atom);
    }

    this.emit('atomAdded', atom);
    return atom;
  }

  /**
   * Create a new node
   */
  addNode(type, name, truthValue) {
    // Check if node already exists
    const existing = this.getNode(type, name);
    if (existing) {
      if (truthValue) {
        existing.updateTruthValue(truthValue.strength, truthValue.confidence);
      }
      return existing;
    }

    const node = new Node(type, name, truthValue);
    return this.addAtom(node);
  }

  /**
   * Create a new link
   */
  addLink(type, outgoing, truthValue) {
    // Ensure all outgoing atoms exist in this atomspace
    const validOutgoing = outgoing.filter(atom => this.atoms.has(atom.id));
    
    if (validOutgoing.length !== outgoing.length) {
      throw new Error('All outgoing atoms must exist in the AtomSpace');
    }

    const link = new Link(type, validOutgoing, truthValue);
    return this.addAtom(link);
  }

  /**
   * Get node by type and name
   */
  getNode(type, name) {
    const typeAtoms = this.typeIndex.get(type);
    if (!typeAtoms) return null;

    for (const atom of typeAtoms) {
      if (atom instanceof Node && atom.name === name) {
        return atom;
      }
    }
    return null;
  }

  /**
   * Get atoms by type
   */
  getAtomsByType(type) {
    return Array.from(this.typeIndex.get(type) || []);
  }

  /**
   * Pattern matching - find atoms matching a pattern
   */
  patternMatch(pattern) {
    const results = [];
    
    if (pattern.type === 'Node') {
      const typeAtoms = this.getAtomsByType(pattern.nodeType);
      results.push(...typeAtoms.filter(atom => 
        !pattern.name || atom.name === pattern.name
      ));
    } else if (pattern.type === 'Link') {
      const typeAtoms = this.getAtomsByType(pattern.linkType);
      results.push(...typeAtoms.filter(link => {
        if (pattern.arity && link.getArity() !== pattern.arity) {
          return false;
        }
        // Add more sophisticated pattern matching logic here
        return true;
      }));
    }

    return results;
  }

  /**
   * Semantic search using vector embeddings
   */
  async semanticSearch(query, options = {}) {
    const threshold = options.threshold || 0.7;
    const limit = options.limit || 10;
    
    // This would integrate with an embedding model like BERT or GPT
    // For now, we'll do simple text similarity
    const results = [];
    
    for (const atom of this.atoms.values()) {
      if (atom instanceof Node && atom.name) {
        const similarity = this.computeTextSimilarity(query, atom.name);
        if (similarity >= threshold) {
          results.push({
            atom,
            similarity,
            relevanceScore: similarity * atom.truthValue.strength
          });
        }
      }
    }

    return results
      .sort((a, b) => b.relevanceScore - a.relevanceScore)
      .slice(0, limit);
  }

  /**
   * Simple text similarity using Jaccard coefficient
   */
  computeTextSimilarity(text1, text2) {
    const tokens1 = new Set(text1.toLowerCase().split(/\s+/));
    const tokens2 = new Set(text2.toLowerCase().split(/\s+/));
    
    const intersection = new Set([...tokens1].filter(x => tokens2.has(x)));
    const union = new Set([...tokens1, ...tokens2]);
    
    return intersection.size / union.size;
  }

  /**
   * Spread activation through the network
   */
  spreadActivation(sourceAtoms, spreadingFactor = 0.8, iterations = 3) {
    const activation = new Map();
    
    // Initialize source activations
    for (const atom of sourceAtoms) {
      activation.set(atom.id, atom.attentionValue.sti);
    }

    for (let i = 0; i < iterations; i++) {
      const newActivation = new Map(activation);
      
      for (const [atomId, currentActivation] of activation) {
        const atom = this.atoms.get(atomId);
        if (!atom || currentActivation <= 0) continue;

        // Spread to connected atoms
        const connected = [...atom.incoming, ...atom.outgoing];
        const activationPerConnection = 
          (currentActivation * spreadingFactor) / connected.length;

        for (const connectedAtom of connected) {
          const currentConnectedActivation = 
            newActivation.get(connectedAtom.id) || 0;
          newActivation.set(
            connectedAtom.id, 
            currentConnectedActivation + activationPerConnection
          );
        }
      }
      
      activation.clear();
      for (const [id, value] of newActivation) {
        if (value > 0.01) { // Threshold to prevent infinite spreading
          activation.set(id, value);
        }
      }
    }

    return activation;
  }

  /**
   * Probabilistic Logic Networks inference
   */
  plnInference(query) {
    const results = [];
    
    // Find relevant knowledge
    const relevantAtoms = this.patternMatch(query);
    
    // Apply PLN rules
    for (const atom of relevantAtoms) {
      // Deduction: if we have A->B and B->C, infer A->C
      if (atom instanceof Link && atom.type === 'ImplicationLink') {
        const implications = this.findImplicationChains(atom);
        for (const chain of implications) {
          const inferredTruthValue = chain.reduce(
            (acc, link) => TruthValue.deduction(acc, link.truthValue),
            new TruthValue(1.0, 1.0)
          );
          
          results.push({
            conclusion: chain[chain.length - 1],
            truthValue: inferredTruthValue,
            rule: 'deduction',
            premises: chain
          });
        }
      }
    }

    return results.sort((a, b) => 
      b.truthValue.strength * b.truthValue.confidence - 
      a.truthValue.strength * a.truthValue.confidence
    );
  }

  /**
   * Find chains of implications for deductive reasoning
   */
  findImplicationChains(startLink, maxDepth = 3, currentChain = []) {
    if (currentChain.length >= maxDepth) {
      return [currentChain];
    }

    const chains = [];
    const consequent = startLink.getOutgoingAtom(1); // Second atom in implication

    // Find links where this consequent is the antecedent
    for (const link of consequent.outgoing) {
      if (link instanceof Link && 
          link.type === 'ImplicationLink' && 
          link.getOutgoingAtom(0) === consequent) {
        
        const newChain = [...currentChain, link];
        chains.push(
          ...this.findImplicationChains(link, maxDepth, newChain)
        );
      }
    }

    if (chains.length === 0) {
      chains.push(currentChain);
    }

    return chains;
  }

  /**
   * Garbage collection based on attention values
   */
  garbageCollect() {
    const atoms = Array.from(this.atoms.values());
    
    // Sort by attention value (STI + LTI)
    atoms.sort((a, b) => {
      const scoreA = a.attentionValue.sti + a.attentionValue.lti;
      const scoreB = b.attentionValue.sti + b.attentionValue.lti;
      return scoreA - scoreB;
    });

    // Remove bottom 20% of atoms
    const toRemove = atoms.slice(0, Math.floor(atoms.length * 0.2));
    
    for (const atom of toRemove) {
      this.removeAtom(atom);
    }

    this.emit('garbageCollected', { removed: toRemove.length });
  }

  /**
   * Remove an atom from the AtomSpace
   */
  removeAtom(atom) {
    // Remove from main storage
    this.atoms.delete(atom.id);
    
    // Remove from type index
    const typeSet = this.typeIndex.get(atom.type);
    if (typeSet) {
      typeSet.delete(atom);
      if (typeSet.size === 0) {
        this.typeIndex.delete(atom.type);
      }
    }
    
    // Remove from name index
    if (atom.name) {
      const nameSet = this.nameIndex.get(atom.name);
      if (nameSet) {
        nameSet.delete(atom);
        if (nameSet.size === 0) {
          this.nameIndex.delete(atom.name);
        }
      }
    }

    // Update incoming/outgoing references
    for (const incomingAtom of atom.incoming) {
      incomingAtom.outgoing.delete(atom);
    }
    for (const outgoingAtom of atom.outgoing) {
      outgoingAtom.incoming.delete(atom);
    }

    this.emit('atomRemoved', atom);
  }

  /**
   * Initialize commerce-specific knowledge predicates
   */
  initializeCommercePredicates() {
    // Product relationships
    this.addNode('ConceptNode', 'Product');
    this.addNode('ConceptNode', 'Customer');
    this.addNode('ConceptNode', 'Order');
    this.addNode('ConceptNode', 'Channel');
    this.addNode('ConceptNode', 'Category');
    this.addNode('ConceptNode', 'Brand');
    
    // Relationship types
    this.addNode('PredicateNode', 'purchases');
    this.addNode('PredicateNode', 'belongs_to_category');
    this.addNode('PredicateNode', 'manufactured_by');
    this.addNode('PredicateNode', 'similar_to');
    this.addNode('PredicateNode', 'frequently_bought_with');
    this.addNode('PredicateNode', 'competes_with');
    this.addNode('PredicateNode', 'substitutes_for');
  }

  /**
   * Add commerce-specific knowledge
   */
  addProductKnowledge(productId, categoryId, brandId, features = {}) {
    const product = this.addNode('ProductNode', productId);
    const category = this.addNode('CategoryNode', categoryId);
    const brand = this.addNode('BrandNode', brandId);
    
    // Product belongs to category
    this.addLink('EvaluationLink', [
      this.getNode('PredicateNode', 'belongs_to_category'),
      this.addLink('ListLink', [product, category])
    ], new TruthValue(1.0, 0.9));
    
    // Product manufactured by brand
    this.addLink('EvaluationLink', [
      this.getNode('PredicateNode', 'manufactured_by'),
      this.addLink('ListLink', [product, brand])
    ], new TruthValue(1.0, 0.9));
    
    // Add feature nodes
    for (const [feature, value] of Object.entries(features)) {
      const featureNode = this.addNode('FeatureNode', feature);
      const valueNode = this.addNode('ValueNode', value.toString());
      
      this.addLink('EvaluationLink', [
        featureNode,
        this.addLink('ListLink', [product, valueNode])
      ], new TruthValue(1.0, 0.8));
    }

    return product;
  }

  /**
   * Add purchase behavior knowledge
   */
  addPurchaseKnowledge(customerId, productId, quantity, timestamp) {
    const customer = this.addNode('CustomerNode', customerId);
    const product = this.getNode('ProductNode', productId) || 
                   this.addNode('ProductNode', productId);
    
    const purchase = this.addLink('EvaluationLink', [
      this.getNode('PredicateNode', 'purchases'),
      this.addLink('ListLink', [customer, product])
    ], new TruthValue(0.9, 0.9));
    
    // Add temporal and quantity information
    const quantityNode = this.addNode('NumberNode', quantity.toString());
    const timestampNode = this.addNode('TimeNode', timestamp.toISOString());
    
    this.addLink('EvaluationLink', [
      this.addNode('PredicateNode', 'purchase_quantity'),
      this.addLink('ListLink', [purchase, quantityNode])
    ]);
    
    this.addLink('EvaluationLink', [
      this.addNode('PredicateNode', 'purchase_time'),
      this.addLink('ListLink', [purchase, timestampNode])
    ]);

    return purchase;
  }

  /**
   * Get product recommendations using PLN reasoning
   */
  getProductRecommendations(customerId, limit = 10) {
    const customer = this.getNode('CustomerNode', customerId);
    if (!customer) return [];

    // Find products this customer has purchased
    const purchasedProducts = [];
    for (const link of customer.outgoing) {
      if (link instanceof Link && link.type === 'EvaluationLink') {
        const predicate = link.getOutgoingAtom(0);
        if (predicate.name === 'purchases') {
          const listLink = link.getOutgoingAtom(1);
          if (listLink instanceof Link) {
            purchasedProducts.push(listLink.getOutgoingAtom(1));
          }
        }
      }
    }

    // Find similar customers and their purchases
    const recommendations = new Map();
    
    for (const product of purchasedProducts) {
      // Find other customers who bought this product
      const similarCustomers = this.findCustomersWhoBought(product);
      
      for (const otherCustomer of similarCustomers) {
        if (otherCustomer === customer) continue;
        
        // Find what else they bought
        const otherPurchases = this.findCustomerPurchases(otherCustomer);
        
        for (const otherProduct of otherPurchases) {
          if (purchasedProducts.includes(otherProduct)) continue;
          
          const currentScore = recommendations.get(otherProduct.id) || 0;
          recommendations.set(otherProduct.id, currentScore + 1);
        }
      }
    }

    // Convert to array and sort by score
    const results = Array.from(recommendations.entries())
      .map(([productId, score]) => ({
        product: this.atoms.get(productId),
        score: score / purchasedProducts.length, // Normalize
        confidence: Math.min(score / 10, 1.0) // Simple confidence measure
      }))
      .sort((a, b) => b.score - a.score)
      .slice(0, limit);

    return results;
  }

  /**
   * Find customers who bought a specific product
   */
  findCustomersWhoBought(product) {
    const customers = [];
    
    for (const link of product.incoming) {
      if (link instanceof Link && link.type === 'EvaluationLink') {
        const predicate = link.getOutgoingAtom(0);
        if (predicate.name === 'purchases') {
          const listLink = link.getOutgoingAtom(1);
          if (listLink instanceof Link) {
            customers.push(listLink.getOutgoingAtom(0));
          }
        }
      }
    }
    
    return customers;
  }

  /**
   * Find all products a customer has purchased
   */
  findCustomerPurchases(customer) {
    const products = [];
    
    for (const link of customer.outgoing) {
      if (link instanceof Link && link.type === 'EvaluationLink') {
        const predicate = link.getOutgoingAtom(0);
        if (predicate.name === 'purchases') {
          const listLink = link.getOutgoingAtom(1);
          if (listLink instanceof Link) {
            products.push(listLink.getOutgoingAtom(1));
          }
        }
      }
    }
    
    return products;
  }

  /**
   * Export knowledge graph in various formats
   */
  exportGraph(format = 'json') {
    switch (format) {
      case 'json':
        return this.exportToJSON();
      case 'cypher':
        return this.exportToCypher();
      case 'turtle':
        return this.exportToTurtle();
      default:
        throw new Error(`Unsupported export format: ${format}`);
    }
  }

  /**
   * Export to JSON format
   */
  exportToJSON() {
    const nodes = [];
    const links = [];
    
    for (const atom of this.atoms.values()) {
      if (atom instanceof Node) {
        nodes.push({
          id: atom.id,
          type: atom.type,
          name: atom.name,
          truthValue: {
            strength: atom.truthValue.strength,
            confidence: atom.truthValue.confidence
          },
          attentionValue: {
            sti: atom.attentionValue.sti,
            lti: atom.attentionValue.lti,
            vlti: atom.attentionValue.vlti
          }
        });
      } else if (atom instanceof Link) {
        links.push({
          id: atom.id,
          type: atom.type,
          outgoing: Array.from(atom.outgoing).map(a => a.id),
          truthValue: {
            strength: atom.truthValue.strength,
            confidence: atom.truthValue.confidence
          }
        });
      }
    }
    
    return {
      nodes,
      links,
      metadata: {
        atomCount: this.atoms.size,
        exportDate: new Date().toISOString()
      }
    };
  }

  /**
   * Get statistics about the AtomSpace
   */
  getStatistics() {
    const stats = {
      totalAtoms: this.atoms.size,
      nodeCount: 0,
      linkCount: 0,
      typeDistribution: {},
      averageConfidence: 0,
      averageStrength: 0,
      attentionStatistics: {
        averageSTI: 0,
        averageLTI: 0,
        averageVLTI: 0
      }
    };

    let totalConfidence = 0;
    let totalStrength = 0;
    let totalSTI = 0;
    let totalLTI = 0;
    let totalVLTI = 0;

    for (const atom of this.atoms.values()) {
      if (atom instanceof Node) {
        stats.nodeCount++;
      } else if (atom instanceof Link) {
        stats.linkCount++;
      }

      // Type distribution
      stats.typeDistribution[atom.type] = 
        (stats.typeDistribution[atom.type] || 0) + 1;

      // Truth value statistics
      totalConfidence += atom.truthValue.confidence;
      totalStrength += atom.truthValue.strength;

      // Attention value statistics
      totalSTI += atom.attentionValue.sti;
      totalLTI += atom.attentionValue.lti;
      totalVLTI += atom.attentionValue.vlti;
    }

    if (this.atoms.size > 0) {
      stats.averageConfidence = totalConfidence / this.atoms.size;
      stats.averageStrength = totalStrength / this.atoms.size;
      stats.attentionStatistics.averageSTI = totalSTI / this.atoms.size;
      stats.attentionStatistics.averageLTI = totalLTI / this.atoms.size;
      stats.attentionStatistics.averageVLTI = totalVLTI / this.atoms.size;
    }

    return stats;
  }
}

// Export singleton instance
export const globalAtomSpace = new AtomSpace({
  maxSize: 10000000, // 10 million atoms
  gcThreshold: 0.85
});