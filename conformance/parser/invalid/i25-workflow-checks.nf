process TREAT {
    input:
    val x

    output:
    val x

    script:
    """
    echo ${x}
    """
}

def helper() {
    count = 1
    TREAT(channel.of(1))
    return count
}

workflow {
    params.extra = 1
    channel.of(1, 2).map { n ->
        doubled = n * 2
        TREAT(channel.of(n))
        doubled
    }
    channel = 3
    println(helper())
    return
}
