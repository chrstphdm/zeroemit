// conformance: unordered
workflow {
    channel.fromPath('data/*.{csv,json}').map { f -> f.name }.view()
    channel.fromPath('data/A0{1,2}.json').map { f -> f.name }.view { n -> "picked ${n}" }
}
