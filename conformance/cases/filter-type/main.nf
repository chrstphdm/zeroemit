// conformance: unordered
workflow {
    channel.of(1, 'a', 2.5, [1], true).filter(Integer).view { x -> "int ${x}" }
    channel.of(1, 'a', 2.5, [1], true).filter(List).view { x -> "list ${x}" }
    channel.of(1, 'a', 2.5, [1], true).filter(Number).view { x -> "num ${x}" }
    channel.of(1, 'a', 2.5, [1], true).filter(Boolean).view { x -> "bool ${x}" }
    channel.of(1, 'a', 2.5, [1], true).filter(BigDecimal).view { x -> "dec ${x}" }
    channel.of([a: 1], [1]).filter(Map).view { x -> "map ${x}" }
}
