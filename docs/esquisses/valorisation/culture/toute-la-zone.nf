process CULTURE {
    input:
    val agent

    output:
    path "${agent.agent}.culture"

    script:
    """
    echo ${agent.agent} > ${agent.agent}.culture
    """
}

process FIX {
    input:
    path reading
    path culture

    output:
    path "${reading.baseName}.fixed.json"

    script:
    """
    cat ${culture} > ${reading.baseName}.fixed.json
    """
}

workflow {
    tiles = channel.fromPath('map/tiles/*.json')
    bacteria = channel.fromPath('agents.csv')
        .splitCsv(header: true)
        .filter { row -> row.target == 'metals' }
    culture = CULTURE(bacteria)
    FIX(tiles, culture.first()).view { f -> f.name }
}
