# Emergent Geometry

Working outline for Pavel Hájek.

**Central question.** From a single causal history, an observer chain and a foliation, how can we construct Cauchy slices with spatial and gauge degrees of freedom and aggregation maps between them? When do these slices converge as rescaled metric-measure spaces in the measured Gromov–Hausdorff sense? At what shrinking scale do observables of segments and simplices spanned by corresponding points converge weakly to observables of infinitesimal geometric objects in the limit?

## 1. Three names

Emergent Geometry, Discrete Geometry, Infrageometry. Explain how the questions and the projects developed at the Wolfram Institute. [Wolfram Institute involvement](https://p135246.github.io/math/software/2026/11/15/wolfram-involvement.html) · [Personal statement](/statements/#pavel-hajek)

## 2. What converges in spectral geometry?

- [mSPACE Prague workshop abstracts](https://wg14.karlin.mff.cuni.cz/abstracts_RMG.pdf), including the quantum-graph talks and Pavel’s talk on the Wolfram Physics Project.
- [Anantharaman et al.](https://arxiv.org/abs/2008.05709) on empirical spectral measures of quantum graphs; [García Trillos et al.](https://arxiv.org/abs/1801.10108) on graph Laplacians approximating a manifold Laplacian.
- [Pedro Jasso’s notebook](https://community.wolfram.com/t/wsrp26-properties-of-discrete-balls-in-lattices-and-grids/27223) on counting vertices in discrete balls on lattices and grids.

## 3. Which geometries fit one graph?

An unlabeled graph gives hop distances. What changes if we know an edge unit, individual edge lengths or the observer scale? Describe the family of compatible geometries and ask for bounds. [Latschev, Theorem 1.1](https://doi.org/10.1007/PL00000526) gives a homotopy recovery result for a sufficiently close metric sample at a suitable Rips scale.

## 4. How should we discretize a surface?

- Sprinkling, hard-sphere contact graphs, and triangular meshes. Which prescribed surfaces admit equal or nearly equal chord lengths?
- [Merna Youssef’s project](https://community.wolfram.com/t/wsri26-anisotropy-of-space-from-discretization/27310). Which distance statistics distinguish an ellipsoid after coordinates and weights are discarded? A closed triangulation has a trivalent **dual**. A triangle in the graph need not bound a face.

## 5. What does one base point tell us?

Vertex transitivity makes rooted invariant measurements independent of the base point. Which measurements still depend on direction? Compare a Cayley graph, an unbounded tiling and a quotient closing into a surface. [TessellationGraph examples](https://github.com/Multihistory/EmergentGeometry/blob/main/InfraGeometry/docs/Symbols/TessellationGraph.md)

## 6. From a slice to a persistent mesopoint

Return to the central proposal. Nearby observer chains give candidate coordinate germs. What persists across slices? How do the aggregation maps act on the spatial base, the gauge fibers, and the points spanning a segment or simplex? Distinguish scaled measured Gromov–Hausdorff convergence of the slices from weak convergence of the object observables. [The shortest-path occupation example](https://github.com/Multihistory/EmergentGeometry/blob/main/InfraGeometry/docs/Tutorials/BreathlessLineTutorial.md)

## Infrageometry — branches for discussion

Substrates and observers; synthetic constructions; Riemannian measurements; topology; fiber bundles; analysis. Then symplectic questions and infraconvergence. [Reviewed branch guide](https://github.com/Multihistory/EmergentGeometry/blob/main/InfraGeometry/docs/Guides/InfrageometryBranches.md)
