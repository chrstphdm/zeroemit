workflow ZONE {
    take:
    tiles

    main:
    treated = tiles.map { t -> t }

    emit:
    treated
    tiles.map { t -> t }
    treated = treated
}

workflow {
    ZONE(channel.of(1))
    println(missing)
}
