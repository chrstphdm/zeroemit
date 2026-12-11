// conformance: unordered
workflow {
    zoneA = channel.of('A01', 'A02', 'A03')
    zoneB = channel.of('B01', 'B02')
    zoneA.mix(zoneB).view { t -> "mixed ${t}" }
    zoneA.mix(zoneB, channel.of('C01')).map { t -> "${t} zone ${t[0]}" }.view()
}
