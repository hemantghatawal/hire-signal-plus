import Foundation
import NaturalLanguage
let model = NLEmbedding.sentenceEmbedding(for: .english)!
let rows = try JSONDecoder().decode([[String]].self,from:FileHandle.standardInput.readDataToEndOfFile())
let refs = rows[0].map {model.vector(for:$0)!}
func cosine(_ a:[Double],_ b:[Double])->Double {
 var x=0.0,y=0.0,z=0.0
 for i in a.indices {x+=a[i]*b[i];y+=a[i]*a[i];z+=b[i]*b[i]}
 return x/max(1e-10,sqrt(y*z))
}
let result = rows.dropFirst().map { row -> [Double] in
 let v=model.vector(for:row[0])!
 return refs.map {cosine(v,$0)}
}
FileHandle.standardOutput.write(try JSONEncoder().encode(result))
