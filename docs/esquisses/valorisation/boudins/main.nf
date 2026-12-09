process BRAID {
    input:
    val n

    output:
    path 'boom_*.txt'

    script:
    """
    for i in \$(seq 1 ${n}); do echo boom > boom_\$i.txt; done
    """
}

process ABSORB {
    input:
    path reading
    path boom

    output:
    path "${reading.baseName}.absorbed.json"

    script:
    """
    cat ${boom} > ${reading.baseName}.absorbed.json
    """
}

workflow {
    tiles = channel.fromPath('map/tiles/*.json')
    booms = BRAID(channel.value(3)).flatten()
    ABSORB(tiles, booms).view { f -> f.name }
}
