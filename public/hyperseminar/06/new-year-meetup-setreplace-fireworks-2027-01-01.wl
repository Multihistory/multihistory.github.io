(* New Year Meetup, 1 January 2027. Run with the SetReplace paclet loaded
   or installed. No custom event ordering or initial coordinates. *)
If[!MemberQ[$Packages, "SetReplace`"], Needs["SetReplace`"]];

rule = {{1, 2}} -> {{1, 2}, {1, 3}, {2, 4}};
init = Table[{1, j}, {j, 2, 13}];

(* The same command as on the thumbnail. These counts are events,
   not generations. Each generation triples the edge count.
   Total events through generation n = 12 (1 + ... + 3^(n-1)). *)
states = SetReplace[init, ToPatternRules[rule], #]& /@ {156, 480, 1452};

springPlot[edges_, ink_] := Module[{g, xy},
  g = IndexGraph[SimpleGraph[Graph[UndirectedEdge @@@ edges]]];
  xy = GraphEmbedding[g, "SpringElectricalEmbedding"];
  Graph[g, VertexCoordinates -> xy, Background -> RGBColor["#06102A"],
    EdgeStyle -> Directive[ink, AbsoluteThickness[1.1]],
    VertexStyle -> Directive[EdgeForm[None], Lighter[ink, .6]],
    VertexSize -> .06, ImagePadding -> 12, ImageSize -> 540]
];

(* The thumbnail additionally rotates and scales the three embeddings,
   colours them by distance from the hub and adds glow and sparkles. *)
MapThread[springPlot, {states, RGBColor /@ {"#FF59C7", "#24BDFF", "#FFA80D"}}]
